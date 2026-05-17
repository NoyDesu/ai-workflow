import type { LLMClient } from '@p1/shared';
import { getDb } from '../db/connection.js';
import { config } from '../config.js';
import { OpenAIAdapter } from './adapters/openai.js';

export function createLLMClient(provider: string): LLMClient {
  const db = getDb();
  const row = db
    .prepare(
      'SELECT * FROM llm_credentials WHERE provider = ? LIMIT 1',
    )
    .get(provider) as {
      api_key_encrypted: string;
      base_url: string;
    } | undefined;

  // Fall back to config key if no DB credential exists
  let apiKey: string;
  let baseURL: string | undefined;

  if (row) {
    apiKey = row.api_key_encrypted;
    baseURL = row.base_url || undefined;
  } else if (provider === 'deepseek' && config.deepseekApiKey) {
    apiKey = config.deepseekApiKey;
    baseURL = config.deepseekBaseUrl;
  } else if (provider === 'openai' && config.openaiApiKey) {
    apiKey = config.openaiApiKey;
    baseURL = undefined;
  } else {
    throw new Error(
      `No credentials configured for provider: ${provider}. Add an API key in Settings first.`,
    );
  }

  if (provider === 'openai' || provider === 'deepseek') {
    return new OpenAIAdapter({
      apiKey,
      baseURL: baseURL || (provider === 'deepseek' ? config.deepseekBaseUrl : undefined),
      provider,
    });
  }

  throw new Error(`Unknown provider: ${provider}`);
}

export function getDefaultLLMClient(): LLMClient | null {
  try {
    return createLLMClient(config.defaultLlmProvider);
  } catch {
    // Fall back to openai if deepseek not configured
    if (config.defaultLlmProvider !== 'openai') {
      try {
        return createLLMClient('openai');
      } catch {
        return null;
      }
    }
    return null;
  }
}
