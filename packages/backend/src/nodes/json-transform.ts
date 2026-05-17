import type { NodeRunner, NodeDefinition, NodeExecutionContext, NodeOutput, ValidationResult, JSONSchema } from '@p1/shared';

interface TransformOp {
  action: 'pick' | 'omit' | 'rename' | 'set';
  field?: string;
  from?: string;
  to?: string;
  value?: unknown;
}

const definition: NodeDefinition = {
  type: 'json_transform',
  displayName: 'JSON Transform',
  description: '声明式 JSON 字段操作',
  category: 'transform',
  icon: 'Wrench',
  inputs: [
    { id: 'input', label: 'Data', schema: { type: 'object' }, required: true },
  ],
  outputs: [
    { id: 'output', label: 'Transformed', schema: { type: 'object' } },
  ],
  configSchema: {
    type: 'object',
    properties: {
      operations: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            action: { type: 'string', enum: ['pick', 'omit', 'rename', 'set'] },
            field: { type: 'string' },
            from: { type: 'string' },
            to: { type: 'string' },
            value: {},
          },
        },
        default: [],
      },
    },
  },
  defaultConfig: { operations: [] },
};

function validate(
  input: Record<string, unknown>,
  _schema: JSONSchema,
): ValidationResult {
  const ops = (input as { operations?: TransformOp[] }).operations;
  if (!ops || !Array.isArray(ops) || ops.length === 0) {
    return { valid: false, errors: ['At least one operation is required'] };
  }
  return { valid: true, errors: [] };
}

async function execute(ctx: NodeExecutionContext): Promise<NodeOutput> {
  const config = ctx.input as Record<string, unknown>;
  const operations = (config.operations || []) as TransformOp[];

  // Get data from upstream node
  const upstreamKeys = Object.keys(ctx.input).filter(k => k !== 'operations');
  let data: Record<string, unknown> = {};
  if (upstreamKeys.length > 0) {
    const upstream = ctx.input[upstreamKeys[0]] as Record<string, unknown>;
    data = typeof upstream === 'object' && upstream !== null ? { ...upstream } : {};
  }

  for (const op of operations) {
    switch (op.action) {
      case 'pick': {
        const fields = (op.field || '').split(',').map(s => s.trim());
        const picked: Record<string, unknown> = {};
        for (const f of fields) {
          if (f in data) picked[f] = data[f];
        }
        data = picked;
        break;
      }
      case 'omit': {
        const fields = (op.field || '').split(',').map(s => s.trim());
        for (const f of fields) {
          delete data[f];
        }
        break;
      }
      case 'rename': {
        if (op.from && op.to && op.from in data) {
          data[op.to] = data[op.from];
          delete data[op.from];
        }
        break;
      }
      case 'set': {
        if (op.field) {
          data[op.field] = op.value;
        }
        break;
      }
    }
  }

  return data;
}

export const jsonTransformNode: NodeRunner = {
  nodeType: 'json_transform',
  definition,
  validate,
  execute,
};
