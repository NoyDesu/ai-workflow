import type { NodeRunner, NodeDefinition } from '@p1/shared';

const runners = new Map<string, NodeRunner>();

export function registerNode(runner: NodeRunner): void {
  if (runners.has(runner.nodeType)) {
    throw new Error(`Node type "${runner.nodeType}" is already registered`);
  }
  runners.set(runner.nodeType, runner);
}

export function getRunner(type: string): NodeRunner | undefined {
  return runners.get(type);
}

export function getRunnerOrThrow(type: string): NodeRunner {
  const runner = runners.get(type);
  if (!runner) throw new Error(`Unknown node type: ${type}`);
  return runner;
}

export function listDefinitions(): NodeDefinition[] {
  return Array.from(runners.values()).map((r) => r.definition);
}

export function getDefinition(type: string): NodeDefinition | undefined {
  return runners.get(type)?.definition;
}
