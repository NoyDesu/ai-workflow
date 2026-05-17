import type { NodeRunner, NodeDefinition, NodeExecutionContext, NodeOutput, ValidationResult, JSONSchema } from '@p1/shared';
import Handlebars from 'handlebars';
import { validateUrl } from '../lib/url-guard.js';

const definition: NodeDefinition = {
  type: 'http_request',
  displayName: 'HTTP Request',
  description: '发起 HTTP 请求',
  category: 'source',
  icon: 'Globe',
  inputs: [],
  outputs: [
    { id: 'response', label: 'Response', schema: { type: 'object' } },
  ],
  configSchema: {
    type: 'object',
    properties: {
      method: { type: 'string', enum: ['GET', 'POST', 'PUT', 'DELETE'], default: 'GET' },
      url: { type: 'string', default: 'https://' },
      headers: { type: 'object', default: {} },
      body: { type: 'string', default: '' },
    },
    required: ['url', 'method'],
  },
  defaultConfig: { method: 'GET', url: '', headers: {}, body: '' },
};

function validate(
  input: Record<string, unknown>,
  schema: JSONSchema,
): ValidationResult {
  const config = input as Record<string, unknown>;
  const errors: string[] = [];
  if (!config.url || typeof config.url !== 'string') {
    errors.push('URL is required');
  }
  return { valid: errors.length === 0, errors };
}

async function execute(ctx: NodeExecutionContext): Promise<NodeOutput> {
  const config = ctx.input as Record<string, unknown>;
  const method = (config.method as string) || 'GET';
  const urlTemplate = (config.url as string) || '';
  const headers = (config.headers as Record<string, string>) || {};
  const bodyStr = (config.body as string) || '';

  const templateCtx = buildTemplateContext(ctx);
  const url = Handlebars.compile(urlTemplate)(templateCtx);
  const body = bodyStr ? Handlebars.compile(bodyStr)(templateCtx) : undefined;

  ctx.log('info', `HTTP ${method} ${url}`);

  const fetchHeaders: Record<string, string> = {};
  for (const [k, v] of Object.entries(headers)) {
    fetchHeaders[k] = Handlebars.compile(v)(templateCtx);
  }
  if (body && !fetchHeaders['content-type']) {
    fetchHeaders['Content-Type'] = 'application/json';
  }

  const safeUrl = validateUrl(url);
  const res = await fetch(safeUrl, { method, headers: fetchHeaders, body });
  const resBody = await res.text();
  let data: unknown = resBody;
  try {
    data = JSON.parse(resBody);
  } catch {}

  return {
    status: res.status,
    headers: Object.fromEntries(res.headers.entries()),
    body: data,
  };
}

function buildTemplateContext(ctx: NodeExecutionContext): Record<string, unknown> {
  return {
    input: ctx.input,
    globals: Object.fromEntries(ctx.globals),
  };
}

export const httpRequestNode: NodeRunner = {
  nodeType: 'http_request',
  definition,
  validate,
  execute,
};
