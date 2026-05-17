import { getDb } from './connection.js';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS _migrations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  applied_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS workflows (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  nodes TEXT NOT NULL DEFAULT '[]',
  edges TEXT NOT NULL DEFAULT '[]',
  globals TEXT NOT NULL DEFAULT '{}',
  error_strategy TEXT DEFAULT 'stop',
  concurrency_limit INTEGER DEFAULT 1,
  trigger_config TEXT DEFAULT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS runs (
  id TEXT PRIMARY KEY,
  workflow_id TEXT NOT NULL REFERENCES workflows(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'queued',
  trigger_type TEXT NOT NULL DEFAULT 'manual',
  started_at TEXT,
  finished_at TEXT,
  error_message TEXT,
  node_states TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS llm_credentials (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  label TEXT DEFAULT '',
  api_key_encrypted TEXT NOT NULL,
  base_url TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS llm_usage (
  id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  node_id TEXT NOT NULL,
  provider TEXT NOT NULL,
  model TEXT NOT NULL,
  prompt_tokens INTEGER DEFAULT 0,
  completion_tokens INTEGER DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_runs_workflow_id ON runs(workflow_id);
CREATE INDEX IF NOT EXISTS idx_llm_usage_run_id ON llm_usage(run_id);
`;

export function runMigrations(): void {
  const db = getDb();
  const applied = db
    .prepare('SELECT name FROM _migrations')
    .all() as { name: string }[];
  const appliedSet = new Set(applied.map((r) => r.name));

  // Run the initial schema if not already applied
  if (!appliedSet.has('001_initial_schema')) {
    db.exec(SCHEMA);
    db.prepare('INSERT INTO _migrations (name) VALUES (?)').run(
      '001_initial_schema',
    );
    console.log('[db] Migration 001_initial_schema applied');
  }
}
