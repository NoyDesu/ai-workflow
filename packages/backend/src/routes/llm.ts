import type { FastifyInstance } from 'fastify';
import crypto from 'node:crypto';
import { getDb } from '../db/connection.js';
import { createLLMClient } from '../llm/factory.js';
import type { ChatMessage } from '@p1/shared';

export async function llmRoutes(app: FastifyInstance): Promise<void> {
  // List configured providers (with masked keys)
  app.get('/api/llm/providers', async (_req, reply) => {
    const db = getDb();
    const rows = db
      .prepare(
        'SELECT id, provider, label, base_url, created_at FROM llm_credentials ORDER BY created_at DESC',
      )
      .all() as Array<{
        id: string;
        provider: string;
        label: string;
        base_url: string;
        created_at: string;
      }>;
    return reply.send({
      providers: rows.map((r) => ({
        id: r.id,
        provider: r.provider,
        label: r.label,
        baseUrl: r.base_url,
        createdAt: r.created_at,
      })),
    });
  });

  // Add a new provider
  app.post<{
    Body: {
      provider: string;
      label?: string;
      apiKey: string;
      baseUrl?: string;
    };
  }>('/api/llm/providers', async (req, reply) => {
    const db = getDb();
    const id = crypto.randomUUID();
    const { provider, label, apiKey, baseUrl } = req.body;

    // Check if provider already exists
    const existing = db
      .prepare('SELECT id FROM llm_credentials WHERE provider = ?')
      .get(provider);
    if (existing) {
      db.prepare(
        `UPDATE llm_credentials SET api_key_encrypted = ?, base_url = ?, label = ?
         WHERE provider = ?`,
      ).run(apiKey, baseUrl ?? '', label ?? '', provider);
      return reply.send({ id: (existing as { id: string }).id });
    }

    db.prepare(
      `INSERT INTO llm_credentials (id, provider, label, api_key_encrypted, base_url)
       VALUES (?, ?, ?, ?, ?)`,
    ).run(id, provider, label ?? '', apiKey, baseUrl ?? '');

    return reply.send({ id });
  });

  // Delete a provider
  app.delete<{ Params: { id: string } }>(
    '/api/llm/providers/:id',
    async (req, reply) => {
      const db = getDb();
      db.prepare('DELETE FROM llm_credentials WHERE id = ?').run(req.params.id);
      return reply.send({ ok: true });
    },
  );

  // Test LLM connection
  app.post<{
    Body: {
      provider: string;
      messages: ChatMessage[];
      model: string;
      thinking?: { type: 'enabled' | 'disabled' };
      reasoningEffort?: 'low' | 'medium' | 'high';
    };
  }>('/api/llm/test', async (req, reply) => {
    try {
      const client = createLLMClient(req.body.provider);
      const resp = await client.chat(req.body.messages, {
        model: req.body.model,
        thinking: req.body.thinking,
        reasoningEffort: req.body.reasoningEffort,
      });
      return reply.send({
        ok: true,
        model: resp.model,
        content: resp.content,
      });
    } catch (err) {
      return reply.status(500).send({
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  });
}
