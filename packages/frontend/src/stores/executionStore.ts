import { create } from 'zustand';

export interface NodeStateUI {
  status: 'idle' | 'running' | 'success' | 'failed';
  output?: unknown;
  error?: string;
  startedAt?: string;
  finishedAt?: string;
}

interface ExecutionStore {
  activeRunId: string | null;
  runStatus: 'idle' | 'running' | 'success' | 'failed';
  nodeStates: Record<string, NodeStateUI>;
  logs: Array<{ timestamp: string; level: string; message: string }>;
  duration?: number;

  startRun: (runId: string) => void;
  updateNodeState: (nodeId: string, state: Partial<NodeStateUI>) => void;
  addLog: (log: { timestamp: string; level: string; message: string }) => void;
  completeRun: (status: 'success' | 'failed', duration?: number) => void;
  reset: () => void;
}

export const useExecutionStore = create<ExecutionStore>((set, get) => ({
  activeRunId: null,
  runStatus: 'idle',
  nodeStates: {},
  logs: [],
  duration: undefined,

  startRun: (runId) =>
    set({
      activeRunId: runId,
      runStatus: 'running',
      nodeStates: {},
      logs: [],
      duration: undefined,
    }),

  updateNodeState: (nodeId, state) =>
    set({
      nodeStates: {
        ...get().nodeStates,
        [nodeId]: { ...get().nodeStates[nodeId], ...state },
      },
    }),

  addLog: (log) =>
    set({ logs: [...get().logs.slice(-200), log] }),

  completeRun: (status, duration) =>
    set({ runStatus: status, duration }),

  reset: () =>
    set({
      activeRunId: null,
      runStatus: 'idle',
      nodeStates: {},
      logs: [],
      duration: undefined,
    }),
}));
