import { registerNode } from './registry.js';
import { httpRequestNode } from './http-request.js';
import { jsonTransformNode } from './json-transform.js';
import { textTemplateNode } from './text-template.js';
import { webhookNode } from './webhook.js';
import { aiChatNode } from './ai-chat.js';

export function registerAllNodes(): void {
  registerNode(httpRequestNode);
  registerNode(jsonTransformNode);
  registerNode(textTemplateNode);
  registerNode(webhookNode);
  registerNode(aiChatNode);
}
