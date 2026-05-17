// WebSocket message types

export type WSMessage =
  | { type: 'node_start'; nodeId: string; timestamp: string }
  | {
      type: 'node_output';
      nodeId: string;
      output: unknown;
      timestamp: string;
    }
  | {
      type: 'node_error';
      nodeId: string;
      error: string;
      timestamp: string;
    }
  | {
      type: 'run_complete';
      status: 'success' | 'failed' | 'timeout';
      duration: number;
      timestamp: string;
    };
