// Workflow definition types

export interface WorkflowNode {
  id: string;
  type: string;
  position: { x: number; y: number };
  data: {
    label: string;
    config: Record<string, unknown>;
    enabled: boolean;
    retryCount: number;
    timeoutMs: number;
  };
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle: string;
  targetHandle: string;
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  globals: Record<string, unknown>;
  triggerConfig?: TriggerConfig;
  errorStrategy: 'stop' | 'skip' | 'fallback';
  concurrencyLimit: number;
  createdAt: string;
  updatedAt: string;
}

export interface TriggerConfig {
  type: 'manual' | 'cron' | 'webhook';
  cronExpression?: string;
  webhookToken?: string;
}

export type RunStatus =
  | 'queued'
  | 'running'
  | 'success'
  | 'failed'
  | 'timeout'
  | 'partial_success';

export type TriggerType = 'manual' | 'cron' | 'webhook';

export interface NodeState {
  nodeId: string;
  nodeType: string;
  status: 'idle' | 'running' | 'success' | 'failed';
  output?: unknown;
  error?: string;
  startedAt?: string;
  finishedAt?: string;
  durationMs?: number;
}

export interface Run {
  id: string;
  workflowId: string;
  status: RunStatus;
  triggerType: TriggerType;
  startedAt?: string;
  finishedAt?: string;
  errorMessage?: string;
  nodeStates: Record<string, NodeState>;
  createdAt: string;
}

export interface RunSummary {
  id: string;
  workflowId: string;
  status: RunStatus;
  triggerType: TriggerType;
  startedAt?: string;
  finishedAt?: string;
  durationMs?: number;
}

export interface WorkflowSummary {
  id: string;
  name: string;
  description: string;
  updatedAt: string;
  createdAt: string;
}
