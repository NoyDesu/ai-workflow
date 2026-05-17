// API request/response types

import type {
  Workflow,
  WorkflowSummary,
  Run,
  RunSummary,
} from './workflow.js';
import type { NodeDefinition } from './nodes.js';
import type { ChatMessage } from './llm.js';

// Workflow endpoints
export interface CreateWorkflowRequest {
  id?: string;
  name: string;
  description?: string;
  nodes: Workflow['nodes'];
  edges: Workflow['edges'];
  globals?: Record<string, unknown>;
}

export interface CreateWorkflowResponse {
  id: string;
}

export interface ListWorkflowsResponse {
  workflows: WorkflowSummary[];
}

export interface GetWorkflowResponse extends Workflow {}

// Run endpoints
export interface TriggerRunResponse {
  runId: string;
}

export interface ListRunsResponse {
  runs: RunSummary[];
}

export interface GetRunResponse extends Run {}

// Node endpoints
export interface ListNodesResponse {
  nodes: NodeDefinition[];
}

export interface GetNodeSchemaResponse {
  configSchema: NodeDefinition['configSchema'];
  inputs: NodeDefinition['inputs'];
  outputs: NodeDefinition['outputs'];
}

// LLM endpoints
export interface LLMProvider {
  id: string;
  provider: string;
  label: string;
  baseUrl: string;
  createdAt: string;
}

export interface CreateLLMProviderRequest {
  provider: string;
  label?: string;
  apiKey: string;
  baseUrl?: string;
}

export interface CreateLLMProviderResponse {
  id: string;
}

export interface ListLLMProvidersResponse {
  providers: LLMProvider[];
}

export interface LLMTestRequest {
  provider: string;
  messages: ChatMessage[];
  model: string;
}

export interface LLMTestResponse {
  ok: boolean;
  model?: string;
  content?: string;
  error?: string;
}

// Health
export interface HealthResponse {
  ok: boolean;
  uptime: number;
}
