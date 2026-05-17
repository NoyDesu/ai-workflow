import type { Workflow, Run, NodeState } from '@p1/shared';
import crypto from 'node:crypto';
import { getDb } from '../db/connection.js';
import { getRunnerOrThrow } from '../nodes/registry.js';
import { getDefaultLLMClient } from '../llm/factory.js';
import { buildNodeContext } from './context.js';
import {
  buildAdjacencyMap,
  topologicalLayers,
  findRootNodes,
} from './scheduler.js';
import { publishRunEvent } from '../ws/run-channel.js';

export async function executeWorkflow(
  workflow: Workflow,
  triggerType: 'manual' | 'cron' | 'webhook' = 'manual',
): Promise<string> {
  const runId = crypto.randomUUID();
  const db = getDb();
  const startedAt = new Date().toISOString();

  // Create run record
  db.prepare(
    `INSERT INTO runs (id, workflow_id, status, trigger_type, started_at, node_states)
     VALUES (?, ?, 'running', ?, ?, '{}')`,
  ).run(runId, workflow.id, triggerType, startedAt);

  const nodeStates = new Map<string, NodeState>();
  const nodeIds = workflow.nodes.map((n) => n.id);
  const adjacency = buildAdjacencyMap(nodeIds, workflow.edges);
  const layers = topologicalLayers(nodeIds, adjacency);
  const rootNodes = findRootNodes(nodeIds, adjacency);

  const globals = new Map<string, unknown>(
    Object.entries(workflow.globals ?? {}),
  );
  const cache = new Map<string, unknown>();
  const logs: Array<{ timestamp: string; level: string; message: string }> = [];
  const abortController = new AbortController();

  // Try to get LLM client (optional — only needed for AI nodes)
  let llm = null;
  try {
    llm = getDefaultLLMClient();
  } catch {
    // No LLM credentials configured, will fail only if an AI node is actually used
  }

  let runFailed = false;

  try {
    for (const layer of layers) {
      const layerPromises = layer.map(async (nodeId) => {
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

          const output = await runner.execute(ctx);
          state.status = 'success';
          state.output = output;
          state.finishedAt = new Date().toISOString();
          state.durationMs =
            new Date(state.finishedAt).getTime() -
            new Date(state.startedAt!).getTime();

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

          // P0 error strategy: stop on first failure
          runFailed = true;
          abortController.abort();
        }
      });

      await Promise.all(layerPromises);

      if (runFailed) break;
    }
  } catch (err) {
    runFailed = true;
  }

  const finishedAt = new Date().toISOString();
  const finalStatus = runFailed ? 'failed' : 'success';
  const duration =
    new Date(finishedAt).getTime() - new Date(startedAt).getTime();

  // Serialize node states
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
    status: finalStatus as 'success' | 'failed',
    duration,
    timestamp: finishedAt,
  });

  return runId;
}
