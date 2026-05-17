import type { NodeRunner, NodeDefinition, NodeExecutionContext, NodeOutput, ValidationResult, JSONSchema } from '@p1/shared';
import Handlebars from 'handlebars';

const definition: NodeDefinition = {
  type: 'text_template',
  displayName: 'Text Template',
  description: 'Handlebars 模板渲染',
  category: 'transform',
  icon: 'FileText',
  inputs: [
    { id: 'input', label: 'Data', schema: { type: 'object' }, required: true },
  ],
  outputs: [
    { id: 'output', label: 'Rendered', schema: { type: 'string' } },
  ],
  configSchema: {
    type: 'object',
    properties: {
      template: { type: 'string', default: '' },
    },
    required: ['template'],
  },
  defaultConfig: { template: '' },
};

function validate(
  input: Record<string, unknown>,
  _schema: JSONSchema,
): ValidationResult {
  const template = (input as { template?: string }).template;
  if (!template || typeof template !== 'string' || template.trim().length === 0) {
    return { valid: false, errors: ['Template is required'] };
  }
  return { valid: true, errors: [] };
}

async function execute(ctx: NodeExecutionContext): Promise<NodeOutput> {
  const config = ctx.input as Record<string, unknown>;
  const templateStr = (config.template as string) || '';

  const templateCtx: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(ctx.input)) {
    if (key !== 'template') {
      templateCtx[key] = value;
    }
  }
  templateCtx['globals'] = Object.fromEntries(ctx.globals);
  templateCtx['input'] = ctx.input;

  const compiled = Handlebars.compile(templateStr);
  const rendered = compiled(templateCtx);

  ctx.log('info', `Template rendered, length: ${rendered.length}`);

  return { rendered };
}

export const textTemplateNode: NodeRunner = {
  nodeType: 'text_template',
  definition,
  validate,
  execute,
};
