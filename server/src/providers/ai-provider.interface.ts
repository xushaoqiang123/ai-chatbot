import type { ChatStreamEvent, ChatStreamRequest } from '../types/chat.js';

export interface AiProvider {
  streamChat(request: ChatStreamRequest, signal?: AbortSignal): AsyncIterable<ChatStreamEvent>;
}
