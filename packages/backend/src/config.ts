export const config = {
  port: (() => { const p = parseInt(process.env.PORT || '', 10); return isNaN(p) ? 3001 : p; })(),
  dbPath: process.env.DB_PATH || './data/workflow.db',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  deepseekApiKey: process.env.DEEPSEEK_API_KEY || '',
  deepseekBaseUrl: process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com',
  defaultLlmProvider: (process.env.DEFAULT_LLM_PROVIDER || 'deepseek') as string,
};
