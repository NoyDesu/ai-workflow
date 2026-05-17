// Node system types

export interface JSONSchema {
  type: 'string' | 'number' | 'boolean' | 'object' | 'array';
  properties?: Record<string, JSONSchema>;
  items?: JSONSchema;
  required?: string[];
  description?: string;
  enum?: string[];
  default?: unknown;
}

export interface InputPort {
  id: string;
  label: string;
  schema: JSONSchema;
  required: boolean;
}

export interface OutputPort {
  id: string;
  label: string;
  schema: JSONSchema;
}

export interface NodeDefinition {
  type: string;
  displayName: string;
  description: string;
  category: 'source' | 'ai' | 'transform' | 'output';
  icon: string;
  inputs: InputPort[];
  outputs: OutputPort[];
  configSchema: JSONSchema;
  defaultConfig: Record<string, unknown>;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export interface NodeOutput {
  [key: string]: unknown;
}

export interface NodeExecutionContext {
  workflowId: string;
  runId: string;
  nodeId: string;
  input: Record<string, unknown>;
  globals: Map<string, unknown>;
  cache: Map<string, unknown>;
  log: (level: 'info' | 'warn' | 'error', message: string) => void;
  signal: AbortSignal;
  llm?: LLMClient;
}

// Lazy import to avoid circular dependency in type definition
import type { LLMClient } from './llm.js';

export interface NodeRunner {
  nodeType: string;
  definition: NodeDefinition;
  validate(
    input: Record<string, unknown>,
    schema: JSONSchema,
  ): ValidationResult;
  execute(ctx: NodeExecutionContext): Promise<NodeOutput>;
}
