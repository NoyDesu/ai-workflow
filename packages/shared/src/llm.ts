// LLM abstraction types

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  toolCalls?: ToolCall[];
  toolCallId?: string;
}

export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface ChatOptions {
  model: string;
  temperature?: number;
  maxTokens?: number;
  responseFormat?: 'text' | 'json_object';
  tools?: ToolDefinition[];
  stop?: string[];
  /** DeepSeek: enable thinking mode (passed via extra_body) */
  thinking?: { type: 'enabled' | 'disabled' };
  /** DeepSeek: reasoning effort level */
  reasoningEffort?: 'low' | 'medium' | 'high';
}

export interface ChatResponse {
  id: string;
  model: string;
  content: string;
  toolCalls?: ToolCall[];
  usage?: {
    promptTokens: number;
    completionTokens: number;
  };
}

export interface ChatChunk {
  id: string;
  model: string;
  content: string;
  finishReason?: string;
}

export interface ModelInfo {
  id: string;
  provider: string;
}

export interface LLMClient {
  chat(messages: ChatMessage[], options?: ChatOptions): Promise<ChatResponse>;
  chatStream(
    messages: ChatMessage[],
    options?: ChatOptions,
  ): AsyncIterable<ChatChunk>;
  embed(input: string | string[]): Promise<number[][]>;
  models(): Promise<ModelInfo[]>;
}
