import type { NodeDefinition } from '@p1/shared';

// P0: Frontend-only display definitions (the backend holds authoritative ones)
// These are used to render the palette and node config forms.
export const nodeDefinitions: NodeDefinition[] = [
  {
    type: 'http_request',
    displayName: 'HTTP Request',
    description: '发起 HTTP 请求获取数据',
    category: 'source',
    icon: 'Globe',
    inputs: [],
    outputs: [{ id: 'response', label: 'Response', schema: { type: 'object' } }],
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
  },
  {
    type: 'ai_chat',
    displayName: 'AI Chat',
    description: '调用 DeepSeek LLM 进行单轮对话',
    category: 'ai',
    icon: 'Brain',
    inputs: [{ id: 'input', label: 'Input', schema: { type: 'object' }, required: true }],
    outputs: [{ id: 'response', label: 'AI Response', schema: { type: 'object' } }],
    configSchema: {
      type: 'object',
      properties: {
        model: { type: 'string', enum: ['deepseek-v4-pro', 'deepseek-v4-flash'], default: 'deepseek-v4-pro' },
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
  },
  {
    type: 'json_transform',
    displayName: 'JSON Transform',
    description: '对 JSON 数据进行字段操作',
    category: 'transform',
    icon: 'Wrench',
    inputs: [{ id: 'input', label: 'Data', schema: { type: 'object' }, required: true }],
    outputs: [{ id: 'output', label: 'Transformed', schema: { type: 'object' } }],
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
  },
  {
    type: 'text_template',
    displayName: 'Text Template',
    description: '使用 Handlebars 模板渲染文本',
    category: 'transform',
    icon: 'FileText',
    inputs: [{ id: 'input', label: 'Data', schema: { type: 'object' }, required: true }],
    outputs: [{ id: 'output', label: 'Rendered', schema: { type: 'string' } }],
    configSchema: {
      type: 'object',
      properties: {
        template: { type: 'string', default: '' },
      },
      required: ['template'],
    },
    defaultConfig: { template: '' },
  },
  {
    type: 'webhook',
    displayName: 'Webhook',
    description: '向外部 URL POST 数据',
    category: 'output',
    icon: 'Webhook',
    inputs: [{ id: 'input', label: 'Payload', schema: { type: 'object' }, required: true }],
    outputs: [{ id: 'output', label: 'Result', schema: { type: 'object' } }],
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
  },
];

export function getNodeDefinition(type: string): NodeDefinition | undefined {
  return nodeDefinitions.find((n) => n.type === type);
}

export const nodeCategoryColors: Record<string, string> = {
  source: 'bg-emerald-600',
  ai: 'bg-purple-600',
  transform: 'bg-amber-600',
  output: 'bg-blue-600',
};
