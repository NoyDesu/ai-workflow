import type { WSMessage } from '@p1/shared';
import type { WebSocket } from 'ws';

const channels = new Map<string, Set<WebSocket>>();

export function subscribe(runId: string, socket: WebSocket): void {
  if (!channels.has(runId)) {
    channels.set(runId, new Set());
  }
  channels.get(runId)!.add(socket);
}

export function unsubscribe(runId: string, socket: WebSocket): void {
  const sockets = channels.get(runId);
  if (sockets) {
    sockets.delete(socket);
    if (sockets.size === 0) channels.delete(runId);
  }
}

export function publishRunEvent(runId: string, message: WSMessage): void {
  const sockets = channels.get(runId);
  if (!sockets) return;
  const data = JSON.stringify(message);
  for (const ws of sockets) {
    if (ws.readyState === ws.OPEN) {
      ws.send(data);
    }
  }
}
