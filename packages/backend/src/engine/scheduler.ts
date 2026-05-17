import type { WorkflowEdge } from '@p1/shared';

export interface AdjacencyMap {
  predecessors: Map<string, string[]>;
  successors: Map<string, string[]>;
}

export function buildAdjacencyMap(
  nodeIds: string[],
  edges: WorkflowEdge[],
): AdjacencyMap {
  const predecessors = new Map<string, string[]>();
  const successors = new Map<string, string[]>();

  for (const id of nodeIds) {
    predecessors.set(id, []);
    successors.set(id, []);
  }

  for (const edge of edges) {
    const preds = predecessors.get(edge.target);
    if (preds) preds.push(edge.source);
    const succs = successors.get(edge.source);
    if (succs) succs.push(edge.target);
  }

  return { predecessors, successors };
}

export function topologicalLayers(
  nodeIds: string[],
  adjacency: AdjacencyMap,
): string[][] {
  const inDegree = new Map<string, number>();
  for (const id of nodeIds) {
    inDegree.set(id, adjacency.predecessors.get(id)?.length ?? 0);
  }

  const layers: string[][] = [];
  const remaining = new Set(nodeIds);

  while (remaining.size > 0) {
    const currentLayer: string[] = [];
    for (const id of remaining) {
      if ((inDegree.get(id) ?? 0) === 0) {
        currentLayer.push(id);
      }
    }

    if (currentLayer.length === 0) {
      // Cycle detected or disconnected nodes — push all remaining
      layers.push(Array.from(remaining));
      break;
    }

    layers.push(currentLayer);
    for (const id of currentLayer) {
      remaining.delete(id);
      const succs = adjacency.successors.get(id) ?? [];
      for (const succ of succs) {
        const current = inDegree.get(succ) ?? 0;
        inDegree.set(succ, Math.max(0, current - 1));
      }
    }
  }

  return layers;
}

export function findRootNodes(
  nodeIds: string[],
  adjacency: AdjacencyMap,
): string[] {
  return nodeIds.filter(
    (id) => (adjacency.predecessors.get(id)?.length ?? 0) === 0,
  );
}
