import type { FastifyInstance } from 'fastify';
import {
  listDefinitions,
  getDefinition,
} from '../nodes/registry.js';

export async function nodeRoutes(app: FastifyInstance): Promise<void> {
  // List all registered node types
  app.get('/api/nodes', async (_req, reply) => {
    return reply.send({ nodes: listDefinitions() });
  });

  // Get schema for a specific node type
  app.get<{ Params: { type: string } }>(
    '/api/nodes/:type/schema',
    async (req, reply) => {
      const def = getDefinition(req.params.type);
      if (!def) {
        return reply.status(404).send({ error: 'Node type not found' });
      }
      return reply.send({
        configSchema: def.configSchema,
        inputs: def.inputs,
        outputs: def.outputs,
      });
    },
  );
}
