import type { NodeExecutionContext, NodeState, Workflow } from '@p1/shared';
import type { LLMClient } from '@p1/shared';
import { buildAdjacencyMap } from './scheduler.js';

export interface BuildContextOptions {
  workflow: Workflow;
  runId: string;
  nodeId: string;
  nodeStates: Map<string, NodeState>;
  globals: Map<string, unknown>;
  cache: Map<string, unknown>;
  signal: AbortSignal;
  logs: Array<{ timestamp: string; level: string; message: string }>;
  llm?: LLMClient;
}

export function buildNodeContext(opts: BuildContextOptions): NodeExecutionContext {
  const nodeIds = opts.workflow.nodes.map((n) => n.id);
  const adjacency = buildAdjacencyMap(nodeIds, opts.workflow.edges);
  const predecessorIds = adjacency.predecessors.get(opts.nodeId) ?? [];

  // Start with the node's own config
  const input: Record<string, unknown> = {};
  const nodeData = opts.workflow.nodes.find((n) => n.id === opts.nodeId);
  if (nodeData) {
    Object.assign(input, nodeData.data.config);
  }

  // Add outputs from predecessor nodes only
  for (const predId of predecessorIds) {
    const state = opts.nodeStates.get(predId);
    if (state?.status === 'success' && state.output != null) {
      input[predId] = state.output;
    }
  }

  return {
    workflowId: opts.workflow.id,
    runId: opts.runId,
    nodeId: opts.nodeId,
    input,
    globals: opts.globals,
    cache: opts.cache,
    log: (level, message) => {
      opts.logs.push({
        timestamp: new Date().toISOString(),
        level,
        message: `[${opts.nodeId}] ${message}`,
      });
    },
    signal: opts.signal,
    llm: opts.llm,
  };
}
