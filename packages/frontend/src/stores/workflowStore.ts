import { create } from 'zustand';
import {
  type Node,
  type Edge,
  type OnNodesChange,
  type OnEdgesChange,
  type OnConnect,
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
  type XYPosition,
} from '@xyflow/react';
import { getNodeDefinition } from '../nodes/definitions';

export interface WorkflowNodeData extends Record<string, unknown> {
  label: string;
  config: Record<string, unknown>;
  enabled: boolean;
  retryCount: number;
  timeoutMs: number;
}

type Snapshot = { nodes: Node<WorkflowNodeData>[]; edges: Edge[] };
let nodeIdCounter = 0;

interface WorkflowStore {
  workflowId: string | null;
  workflowName: string;
  isDirty: boolean;
  nodes: Node<WorkflowNodeData>[];
  edges: Edge[];

  // Undo/redo
  undoStack: Snapshot[];
  redoStack: Snapshot[];

  setWorkflowId: (id: string | null) => void;
  setWorkflowName: (name: string) => void;
  onNodesChange: OnNodesChange<Node<WorkflowNodeData>>;
  onEdgesChange: OnEdgesChange;
  onConnect: OnConnect;
  addNode: (type: string, position: XYPosition) => void;
  updateNodeConfig: (nodeId: string, config: Record<string, unknown>) => void;
  removeSelectedNodes: () => void;
  loadWorkflow: (data: {
    id: string;
    name: string;
    nodes: Node<WorkflowNodeData>[];
    edges: Edge[];
  }) => void;
  resetCanvas: () => void;
  pushSnapshot: () => void;
  undo: () => void;
  redo: () => void;
  getNodeById: (id: string) => Node<WorkflowNodeData> | undefined;
}

export const useWorkflowStore = create<WorkflowStore>((set, get) => ({
  workflowId: null,
  workflowName: 'Untitled Workflow',
  isDirty: false,
  nodes: [],
  edges: [],
  undoStack: [],
  redoStack: [],

  setWorkflowId: (id) => set({ workflowId: id }),
  setWorkflowName: (name) => set({ workflowName: name, isDirty: true }),

  onNodesChange: (changes) => {
    set({ nodes: applyNodeChanges(changes, get().nodes) as Node<WorkflowNodeData>[], isDirty: true });
  },

  onEdgesChange: (changes) => {
    set({ edges: applyEdgeChanges(changes, get().edges), isDirty: true });
  },

  onConnect: (connection) => {
    set({ edges: addEdge(connection, get().edges), isDirty: true });
  },

  addNode: (type, position) => {
    const def = getNodeDefinition(type);
    if (!def) return;
    const id = `node_${++nodeIdCounter}`;
    get().pushSnapshot();
    const newNode: Node<WorkflowNodeData> = {
      id,
      type,
      position,
      data: {
        label: def.displayName,
        config: { ...def.defaultConfig },
        enabled: true,
        retryCount: 3,
        timeoutMs: 300000,
      },
    };
    set({ nodes: [...get().nodes, newNode], isDirty: true });
  },

  updateNodeConfig: (nodeId, config) => {
    set({
      nodes: get().nodes.map((n) =>
        n.id === nodeId
          ? { ...n, data: { ...n.data, config: { ...n.data.config, ...config } } }
          : n,
      ),
      isDirty: true,
    });
  },

  removeSelectedNodes: () => {
    get().pushSnapshot();
    set({ nodes: get().nodes.filter((n) => !n.selected), edges: get().edges.filter((e) => !e.selected), isDirty: true });
  },

  loadWorkflow: (data) => {
    set({
      workflowId: data.id,
      workflowName: data.name,
      nodes: data.nodes,
      edges: data.edges,
      isDirty: false,
      undoStack: [],
      redoStack: [],
    });
  },

  resetCanvas: () => {
    set({
      workflowId: null,
      workflowName: 'Untitled Workflow',
      nodes: [],
      edges: [],
      isDirty: false,
      undoStack: [],
      redoStack: [],
    });
  },

  pushSnapshot: () => {
    const { nodes, edges, undoStack } = get();
    set({
      undoStack: [...undoStack.slice(-50), { nodes: JSON.parse(JSON.stringify(nodes)), edges: JSON.parse(JSON.stringify(edges)) }],
      redoStack: [],
    });
  },

  undo: () => {
    const { undoStack, nodes, edges } = get();
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    set({
      undoStack: undoStack.slice(0, -1),
      redoStack: [...get().redoStack, { nodes: JSON.parse(JSON.stringify(nodes)), edges: JSON.parse(JSON.stringify(edges)) }],
      nodes: prev.nodes,
      edges: prev.edges,
      isDirty: true,
    });
  },

  redo: () => {
    const { redoStack, nodes, edges } = get();
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    set({
      redoStack: redoStack.slice(0, -1),
      undoStack: [...get().undoStack, { nodes: JSON.parse(JSON.stringify(nodes)), edges: JSON.parse(JSON.stringify(edges)) }],
      nodes: next.nodes,
      edges: next.edges,
      isDirty: true,
    });
  },

  getNodeById: (id) => get().nodes.find((n) => n.id === id),
}));
