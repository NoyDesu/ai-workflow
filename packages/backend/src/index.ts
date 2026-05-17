import Fastify from 'fastify';
import cors from '@fastify/cors';
import fastifyWebsocket from '@fastify/websocket';
import { config } from './config.js';
import { runMigrations } from './db/migrate.js';
import { registerAllNodes } from './nodes/register-all.js';
import { workflowRoutes } from './routes/workflows.js';
import { nodeRoutes } from './routes/nodes.js';
import { llmRoutes } from './routes/llm.js';
import { listDefinitions } from './nodes/registry.js';
import { subscribe, unsubscribe } from './ws/run-channel.js';

const app = Fastify({ logger: true });

// Register plugins
await app.register(cors, { origin: true });
await app.register(fastifyWebsocket);

// Health check
app.get('/api/health', async () => ({
  ok: true,
  uptime: process.uptime(),
}));

// WebSocket endpoint for run status
app.register(async function wsRoutes(instance) {
  instance.get(
    '/ws/runs/:runId',
    { websocket: true },
    (socket, req) => {
      const params = req.params as { runId: string };
      const runId = params.runId;

      subscribe(runId, socket);

      socket.on('close', () => {
        unsubscribe(runId, socket);
      });

      socket.on('message', () => {
        // Client keepalive — ignore
      });
    },
  );
});

// Register API routes
await app.register(workflowRoutes);
await app.register(nodeRoutes);
await app.register(llmRoutes);

// Initialize
runMigrations();
registerAllNodes();

console.log(`Registered ${listDefinitions().length} node types`);

// Start
try {
  await app.listen({ port: config.port, host: '0.0.0.0' });
  console.log(`Backend running on http://localhost:${config.port}`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
