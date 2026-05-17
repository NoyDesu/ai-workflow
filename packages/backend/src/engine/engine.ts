import type { Workflow, NodeState } from '@p1/shared';
import crypto from 'node:crypto';
import { getDb } from '../db/connection.js';
import { getRunnerOrThrow } from '../nodes/registry.js';
import { getDefaultLLMClient } from '../llm/factory.js';
import { buildNodeContext } from './context.js';
import {
  buildAdjacencyMap,
  topologicalLayers,
} from './scheduler.js';
import { publishRunEvent } from '../ws/run-channel.js';

const DEFAULT_NODE_TIMEOUT = 300_000; // 5 minutes
const DEFAULT_WORKFLOW_TIMEOUT = 1_800_000; // 30 minutes

export async function executeWorkflow(
  workflow: Workflow,
  triggerType: 'manual' | 'cron' | 'webhook' = 'manual',
): Promise<string> {
  const runId = crypto.randomUUID();
  const db = getDb();
  const startedAt = new Date().toISOString();
  const errorStrategy = workflow.errorStrategy || 'stop';

  db.prepare(
    `INSERT INTO runs (id, workflow_id, status, trigger_type, started_at, node_states)
     VALUES (?, ?, 'running', ?, ?, '{}')`,
  ).run(runId, workflow.id, triggerType, startedAt);

  const nodeStates = new Map<string, NodeState>();
  const nodeIds = workflow.nodes.map((n) => n.id);
  const adjacency = buildAdjacencyMap(nodeIds, workflow.edges);
  const layers = topologicalLayers(nodeIds, adjacency);

  const globals = new Map<string, unknown>(
    Object.entries(workflow.globals ?? {}),
  );
  const cache = new Map<string, unknown>();
  const logs: Array<{ timestamp: string; level: string; message: string }> = [];

  let llm = null;
  try {
    llm = getDefaultLLMClient();
  } catch { /* AI nodes will fail if used without credentials */ }

  let hasFailed = false;
  let hasSuccess = false;

  // Workflow-level timeout via AbortController
  const abortController = new AbortController();
  const workflowTimer = setTimeout(() => abortController.abort(), DEFAULT_WORKFLOW_TIMEOUT);

  try {
    for (const layer of layers) {
      // Limit concurrency per layer
      const concurrency = Math.max(1, workflow.concurrencyLimit || 1);
      for (let i = 0; i < layer.length; i += concurrency) {
        const batch = layer.slice(i, i + concurrency);

        const batchPromises = batch.map(async (nodeId) => {
          const node = workflow.nodes.find((n) => n.id === nodeId);
          if (!node || !node.data.enabled) return;

          const runner = getRunnerOrThrow(node.type);
          const state: NodeState = {
            nodeId,
            nodeType: node.type,
            status: 'running',
            startedAt: new Date().toISOString(),
          };
          nodeStates.set(nodeId, state);

          publishRunEvent(runId, {
            type: 'node_start',
            nodeId,
            timestamp: state.startedAt!,
          });

          // Check if workflow was aborted before starting this node
          if (abortController.signal.aborted) return;

          try {
            const ctx = buildNodeContext({
              workflow,
              runId,
              nodeId,
              nodeStates,
              globals,
              cache,
              signal: abortController.signal,
              logs,
              llm: llm ?? undefined,
            });

            const nodeTimeout = node.data.timeoutMs || DEFAULT_NODE_TIMEOUT;
            const output = await Promise.race([
              runner.execute(ctx),
              new Promise<never>((_, reject) =>
                setTimeout(() => reject(new Error(`Node timeout after ${nodeTimeout}ms`)), nodeTimeout),
              ),
            ]);

            state.status = 'success';
            state.output = output;
            state.finishedAt = new Date().toISOString();
            state.durationMs =
              new Date(state.finishedAt).getTime() -
              new Date(state.startedAt!).getTime();
            hasSuccess = true;

            publishRunEvent(runId, {
              type: 'node_output',
              nodeId,
              output,
              timestamp: state.finishedAt,
            });
          } catch (err) {
            state.status = 'failed';
            state.error = err instanceof Error ? err.message : String(err);
            state.finishedAt = new Date().toISOString();
            nodeStates.set(nodeId, state);

            publishRunEvent(runId, {
              type: 'node_error',
              nodeId,
              error: state.error,
              timestamp: state.finishedAt,
            });

            hasFailed = true;

            if (errorStrategy === 'stop') {
              abortController.abort();
            }
            // 'skip' and 'fallback': let downstream nodes handle missing outputs
          }
        });

        await Promise.all(batchPromises);

        if (abortController.signal.aborted && errorStrategy === 'stop') break;
      }
      if (abortController.signal.aborted && errorStrategy === 'stop') break;
    }
  } catch (err) {
    hasFailed = true;
  } finally {
    clearTimeout(workflowTimer);
  }

  const finishedAt = new Date().toISOString();
  const duration =
    new Date(finishedAt).getTime() - new Date(startedAt).getTime();

  let finalStatus: string;
  if (abortController.signal.aborted && errorStrategy === 'stop') {
    finalStatus = 'failed';
  } else if (hasFailed && hasSuccess) {
    finalStatus = 'partial_success';
  } else if (hasFailed) {
    finalStatus = 'failed';
  } else {
    finalStatus = 'success';
  }

  const nodeStatesObj: Record<string, NodeState> = {};
  for (const [id, state] of nodeStates) {
    nodeStatesObj[id] = state;
  }

  db.prepare(
    `UPDATE runs SET status = ?, finished_at = ?, node_states = ?
     WHERE id = ?`,
  ).run(finalStatus, finishedAt, JSON.stringify(nodeStatesObj), runId);

  publishRunEvent(runId, {
    type: 'run_complete',
    status: finalStatus as 'success' | 'failed' | 'timeout',
    duration,
    timestamp: finishedAt,
  });

  return runId;
}
