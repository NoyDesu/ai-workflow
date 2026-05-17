import type { LLMClient, ChatMessage, ChatOptions, ChatResponse, ChatChunk, ModelInfo } from '@p1/shared';
import OpenAI from 'openai';

export class OpenAIAdapter implements LLMClient {
  private client: OpenAI;
  private provider: string;

  constructor(config: { apiKey: string; baseURL?: string; provider?: string }) {
    this.client = new OpenAI({
      apiKey: config.apiKey,
      baseURL: config.baseURL || undefined,
    });
    this.provider = config.provider || 'openai';
  }

  async chat(messages: ChatMessage[], options?: ChatOptions): Promise<ChatResponse> {
    // DeepSeek-specific extra params via extra_body
    const extraBody: Record<string, unknown> = {};
    if (this.provider === 'deepseek' && options?.thinking) {
      extraBody.thinking = options.thinking;
    }
    if (this.provider === 'deepseek' && options?.reasoningEffort) {
      extraBody.reasoning_effort = options.reasoningEffort;
    }

    const resp = await this.client.chat.completions.create({
      model: options?.model ?? 'deepseek-v4-pro',
      messages: messages.map((m) => ({
        role: m.role as 'system' | 'user' | 'assistant',
        content: m.content,
      })),
      temperature: options?.temperature,
      max_tokens: options?.maxTokens,
      response_format: options?.responseFormat === 'json_object'
        ? { type: 'json_object' as const }
        : undefined,
    }, Object.keys(extraBody).length > 0 ? { body: extraBody } : undefined);

    const choice = resp.choices[0];
    return {
      id: resp.id,
      model: resp.model,
      content: choice?.message?.content ?? '',
      usage: resp.usage
        ? {
            promptTokens: resp.usage.prompt_tokens,
            completionTokens: resp.usage.completion_tokens,
          }
        : undefined,
    };
  }

  async *chatStream(
    messages: ChatMessage[],
    options?: ChatOptions,
  ): AsyncIterable<ChatChunk> {
    const extraBody: Record<string, unknown> = {};
    if (this.provider === 'deepseek' && options?.thinking) {
      extraBody.thinking = options.thinking;
    }
    if (this.provider === 'deepseek' && options?.reasoningEffort) {
      extraBody.reasoning_effort = options.reasoningEffort;
    }

    const stream = await this.client.chat.completions.create({
      model: options?.model ?? 'deepseek-v4-pro',
      messages: messages.map((m) => ({
        role: m.role as 'system' | 'user' | 'assistant',
        content: m.content,
      })),
      temperature: options?.temperature,
      max_tokens: options?.maxTokens,
      stream: true,
    }, Object.keys(extraBody).length > 0 ? { body: extraBody } : undefined);

    for await (const chunk of stream) {
      yield {
        id: chunk.id,
        model: chunk.model,
        content: chunk.choices[0]?.delta?.content ?? '',
        finishReason: chunk.choices[0]?.finish_reason ?? undefined,
      };
    }
  }

  async embed(_input: string | string[]): Promise<number[][]> {
    throw new Error('Embeddings not implemented in P0');
  }

  async models(): Promise<ModelInfo[]> {
    const list = await this.client.models.list();
    return list.data.map((m) => ({ id: m.id, provider: 'openai' }));
  }
}
