import type { NodeRunner, NodeDefinition, NodeExecutionContext, NodeOutput, ValidationResult, JSONSchema } from '@p1/shared';
import Handlebars from 'handlebars';

const definition: NodeDefinition = {
  type: 'ai_chat',
  displayName: 'AI Chat',
  description: '单轮 LLM 对话',
  category: 'ai',
  icon: 'Brain',
  inputs: [
    { id: 'input', label: 'Input', schema: { type: 'object' }, required: true },
  ],
  outputs: [
    { id: 'response', label: 'AI Response', schema: { type: 'object' } },
  ],
  configSchema: {
    type: 'object',
    properties: {
      model: { type: 'string', default: 'deepseek-v4-pro' },
      systemPrompt: { type: 'string', default: '' },
      userPromptTemplate: { type: 'string', default: '{{ input }}' },
      temperature: { type: 'number', default: 0.7 },
      maxTokens: { type: 'number', default: 4096 },
      thinking: { type: 'string', enum: ['enabled', 'disabled'], default: 'disabled' },
    },
    required: ['model', 'userPromptTemplate'],
  },
  defaultConfig: {
    model: 'deepseek-v4-pro',
    systemPrompt: '',
    userPromptTemplate: '{{ input }}',
    temperature: 0.7,
    maxTokens: 4096,
    thinking: 'disabled',
  },
};

function validate(
  input: Record<string, unknown>,
  _schema: JSONSchema,
): ValidationResult {
  const config = input as Record<string, unknown>;
  const errors: string[] = [];
  if (!config.model || typeof config.model !== 'string') {
    errors.push('Model is required');
  }
  return { valid: errors.length === 0, errors };
}

async function execute(ctx: NodeExecutionContext): Promise<NodeOutput> {
  if (!ctx.llm) {
    throw new Error('LLM client not available. Configure a DeepSeek or OpenAI API key in Settings.');
  }

  const config = ctx.input as Record<string, unknown>;
  const model = (config.model as string) || 'deepseek-v4-pro';
  const systemPrompt = (config.systemPrompt as string) || '';
  const userPromptTemplate = (config.userPromptTemplate as string) || '{{ input }}';
  const temperature = (config.temperature as number) ?? 0.7;
  const maxTokens = (config.maxTokens as number) ?? 4096;
  const thinkingEnabled = (config.thinking as string) === 'enabled';

  // Build template context
  const templateCtx: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(ctx.input)) {
    if (key !== 'model' && key !== 'systemPrompt' && key !== 'userPromptTemplate' &&
        key !== 'temperature' && key !== 'maxTokens' && key !== 'thinking') {
      templateCtx[key] = value;
    }
  }
  templateCtx['globals'] = Object.fromEntries(ctx.globals);

  const userContent = Handlebars.compile(userPromptTemplate)(templateCtx);

  const messages: Array<{ role: 'system' | 'user'; content: string }> = [];
  if (systemPrompt) {
    messages.push({ role: 'system', content: systemPrompt });
  }
  messages.push({ role: 'user', content: userContent });

  ctx.log('info', `AI Chat: calling ${model}${thinkingEnabled ? ' (thinking enabled)' : ''}`);
  const response = await ctx.llm.chat(messages, {
    model,
    temperature,
    maxTokens,
    thinking: thinkingEnabled ? { type: 'enabled' } : undefined,
  });

  return {
    content: response.content,
    model: response.model,
    usage: response.usage,
  };
}

export const aiChatNode: NodeRunner = {
  nodeType: 'ai_chat',
  definition,
  validate,
  execute,
};
