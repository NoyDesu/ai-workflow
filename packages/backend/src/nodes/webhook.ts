import type { NodeRunner, NodeDefinition, NodeExecutionContext, NodeOutput, ValidationResult, JSONSchema } from '@p1/shared';
import { validateUrl } from '../lib/url-guard.js';

const definition: NodeDefinition = {
  type: 'webhook',
  displayName: 'Webhook',
  description: '向外部 URL POST 数据',
  category: 'output',
  icon: 'Webhook',
  inputs: [
    { id: 'input', label: 'Payload', schema: { type: 'object' }, required: true },
  ],
  outputs: [
    { id: 'output', label: 'Result', schema: { type: 'object' } },
  ],
  configSchema: {
    type: 'object',
    properties: {
      url: { type: 'string', default: 'https://' },
      method: { type: 'string', enum: ['POST', 'PUT', 'PATCH'], default: 'POST' },
      headers: { type: 'object', default: {} },
    },
    required: ['url'],
  },
  defaultConfig: { url: '', method: 'POST', headers: {} },
};

function validate(
  input: Record<string, unknown>,
  _schema: JSONSchema,
): ValidationResult {
  const url = (input as { url?: string }).url;
  if (!url || typeof url !== 'string') {
    return { valid: false, errors: ['URL is required'] };
  }
  return { valid: true, errors: [] };
}

async function execute(ctx: NodeExecutionContext): Promise<NodeOutput> {
  const config = ctx.input as Record<string, unknown>;
  const url = (config.url as string) || '';
  const method = (config.method as string) || 'POST';
  const headers = (config.headers as Record<string, string>) || {};

  // Build payload from upstream data (excluding config fields)
  const payload: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(ctx.input)) {
    if (key !== 'url' && key !== 'method' && key !== 'headers') {
      payload[key] = value;
    }
  }

  const safeUrl = validateUrl(url);
  ctx.log('info', `Webhook ${method} ${safeUrl}`);

  const res = await fetch(safeUrl, {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(payload),
  });

  const resBody = await res.text();
  return { status: res.status, body: resBody };
}

export const webhookNode: NodeRunner = {
  nodeType: 'webhook',
  definition,
  validate,
  execute,
};
