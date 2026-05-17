import type { FastifyInstance } from 'fastify';
import crypto from 'node:crypto';
import { getDb } from '../db/connection.js';
import { executeWorkflow } from '../engine/engine.js';
import type { Workflow } from '@p1/shared';

export async function workflowRoutes(app: FastifyInstance): Promise<void> {
  // List all workflows
  app.get('/api/workflows', async (_req, reply) => {
    const db = getDb();
    const rows = db
      .prepare(
        'SELECT id, name, description, updated_at, created_at FROM workflows ORDER BY updated_at DESC',
      )
      .all() as Array<{
        id: string;
        name: string;
        description: string;
        updated_at: string;
        created_at: string;
      }>;
    return reply.send({
      workflows: rows.map((r) => ({
        id: r.id,
        name: r.name,
        description: r.description,
        updatedAt: r.updated_at,
        createdAt: r.created_at,
      })),
    });
  });

  // Get workflow by ID
  app.get<{ Params: { id: string } }>(
    '/api/workflows/:id',
    async (req, reply) => {
      const db = getDb();
      const row = db
        .prepare('SELECT * FROM workflows WHERE id = ?')
        .get(req.params.id) as Record<string, unknown> | undefined;
      if (!row) {
        return reply.status(404).send({ error: 'Workflow not found' });
      }
      return reply.send(deserializeWorkflow(row));
    },
  );

  // Create or update workflow
  app.post<{
    Body: {
      id?: string;
      name: string;
      description?: string;
      nodes: Workflow['nodes'];
      edges: Workflow['edges'];
      globals?: Record<string, unknown>;
      errorStrategy?: Workflow['errorStrategy'];
      concurrencyLimit?: number;
      triggerConfig?: Workflow['triggerConfig'];
    };
  }>('/api/workflows', async (req, reply) => {
    const db = getDb();
    const id = req.body.id || crypto.randomUUID();
    const now = new Date().toISOString();
    const triggerConfig = req.body.triggerConfig
      ? JSON.stringify(req.body.triggerConfig)
      : null;

    const existing = db
      .prepare('SELECT id FROM workflows WHERE id = ?')
      .get(id);

    if (existing) {
      db.prepare(
        `UPDATE workflows SET name = ?, description = ?, nodes = ?, edges = ?,
         globals = ?, error_strategy = ?, concurrency_limit = ?,
         trigger_config = ?, updated_at = ? WHERE id = ?`,
      ).run(
        req.body.name,
        req.body.description ?? '',
        JSON.stringify(req.body.nodes),
        JSON.stringify(req.body.edges),
        JSON.stringify(req.body.globals ?? {}),
        req.body.errorStrategy ?? 'stop',
        req.body.concurrencyLimit ?? 1,
        triggerConfig,
        now,
        id,
      );
    } else {
      db.prepare(
        `INSERT INTO workflows (id, name, description, nodes, edges, globals,
         error_strategy, concurrency_limit, trigger_config, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        id,
        req.body.name,
        req.body.description ?? '',
        JSON.stringify(req.body.nodes),
        JSON.stringify(req.body.edges),
        JSON.stringify(req.body.globals ?? {}),
        req.body.errorStrategy ?? 'stop',
        req.body.concurrencyLimit ?? 1,
        triggerConfig,
        now,
        now,
      );
    }

    return reply.send({ id });
  });

  // Delete workflow
  app.delete<{ Params: { id: string } }>(
    '/api/workflows/:id',
    async (req, reply) => {
      const db = getDb();
      db.prepare('DELETE FROM workflows WHERE id = ?').run(req.params.id);
      return reply.send({ ok: true });
    },
  );

  // Trigger workflow run
  app.post<{ Params: { id: string } }>(
    '/api/workflows/:id/run',
    async (req, reply) => {
      const db = getDb();
      const row = db
        .prepare('SELECT * FROM workflows WHERE id = ?')
        .get(req.params.id) as Record<string, unknown> | undefined;
      if (!row) {
        return reply.status(404).send({ error: 'Workflow not found' });
      }

      const workflow = deserializeWorkflow(row);
      const runId = await executeWorkflow(workflow, 'manual');
      return reply.send({ runId });
    },
  );

  // List runs for a workflow
  app.get<{ Params: { id: string } }>(
    '/api/workflows/:id/runs',
    async (req, reply) => {
      const db = getDb();
      const rows = db
        .prepare(
          `SELECT id, workflow_id, status, trigger_type, started_at, finished_at
           FROM runs WHERE workflow_id = ? ORDER BY created_at DESC LIMIT 50`,
        )
        .all(req.params.id) as Array<{
          id: string;
          workflow_id: string;
          status: string;
          trigger_type: string;
          started_at: string | null;
          finished_at: string | null;
        }>;
      return reply.send({
        runs: rows.map((r) => ({
          id: r.id,
          workflowId: r.workflow_id,
          status: r.status,
          triggerType: r.trigger_type,
          startedAt: r.started_at,
          finishedAt: r.finished_at,
          durationMs:
            r.started_at && r.finished_at
              ? new Date(r.finished_at).getTime() -
                new Date(r.started_at).getTime()
              : undefined,
        })),
      });
    },
  );

  // Get run detail
  app.get<{ Params: { runId: string } }>(
    '/api/runs/:runId',
    async (req, reply) => {
      const db = getDb();
      const row = db
        .prepare('SELECT * FROM runs WHERE id = ?')
        .get(req.params.runId) as Record<string, unknown> | undefined;
      if (!row) {
        return reply.status(404).send({ error: 'Run not found' });
      }
      return reply.send({
        id: row.id,
        workflowId: row.workflow_id,
        status: row.status,
        triggerType: row.trigger_type,
        startedAt: row.started_at,
        finishedAt: row.finished_at,
        errorMessage: row.error_message,
        nodeStates:
          typeof row.node_states === 'string'
            ? JSON.parse(row.node_states as string)
            : row.node_states,
        createdAt: row.created_at,
      });
    },
  );
}

function deserializeWorkflow(row: Record<string, unknown>): Workflow {
  return {
    id: row.id as string,
    name: row.name as string,
    description: (row.description as string) || '',
    nodes:
      typeof row.nodes === 'string'
        ? JSON.parse(row.nodes as string)
        : (row.nodes as Workflow['nodes']),
    edges:
      typeof row.edges === 'string'
        ? JSON.parse(row.edges as string)
        : (row.edges as Workflow['edges']),
    globals:
      typeof row.globals === 'string'
        ? JSON.parse(row.globals as string)
        : (row.globals as Record<string, unknown>),
    errorStrategy: (row.error_strategy as Workflow['errorStrategy']) || 'stop',
    concurrencyLimit: (row.concurrency_limit as number) ?? 1,
    triggerConfig:
      typeof row.trigger_config === 'string' && row.trigger_config
        ? JSON.parse(row.trigger_config as string)
        : undefined,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}
