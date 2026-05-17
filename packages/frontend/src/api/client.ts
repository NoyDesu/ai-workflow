const BASE_URL = '/api';

async function request<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const api = {
  // Workflows
  listWorkflows: () =>
    request<{ workflows: Array<{ id: string; name: string; description: string; updatedAt: string; createdAt: string }> }>('/workflows'),

  getWorkflow: (id: string) =>
    request<Record<string, unknown>>(`/workflows/${id}`),

  saveWorkflow: (body: {
    id?: string;
    name: string;
    description?: string;
    nodes: unknown[];
    edges: unknown[];
    globals?: Record<string, unknown>;
  }) =>
    request<{ id: string }>('/workflows', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  deleteWorkflow: (id: string) =>
    request<{ ok: boolean }>(`/workflows/${id}`, { method: 'DELETE' }),

  // Runs
  triggerRun: (workflowId: string) =>
    request<{ runId: string }>(`/workflows/${workflowId}/run`, {
      method: 'POST',
    }),

  listRuns: (workflowId: string) =>
    request<{
      runs: Array<{
        id: string;
        workflowId: string;
        status: string;
        triggerType: string;
        startedAt?: string;
        finishedAt?: string;
        durationMs?: number;
      }>;
    }>(`/workflows/${workflowId}/runs`),

  getRun: (runId: string) =>
    request<Record<string, unknown>>(`/runs/${runId}`),

  // Nodes
  listNodes: () =>
    request<{ nodes: Array<Record<string, unknown>> }>('/nodes'),

  // LLM
  listProviders: () =>
    request<{ providers: Array<Record<string, unknown>> }>('/llm/providers'),

  addProvider: (body: {
    provider: string;
    label?: string;
    apiKey: string;
    baseUrl?: string;
  }) =>
    request<{ id: string }>('/llm/providers', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  deleteProvider: (id: string) =>
    request<{ ok: boolean }>(`/llm/providers/${id}`, { method: 'DELETE' }),

  testLLM: (body: {
    provider: string;
    messages: Array<{ role: string; content: string }>;
    model: string;
  }) =>
    request<{ ok: boolean; model: string; content: string }>('/llm/test', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
};
