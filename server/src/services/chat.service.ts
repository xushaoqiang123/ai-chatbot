import type { AiProvider } from '../providers/ai-provider.interface.js';
import type { ChatStreamRequest } from '../types/chat.js';

export class ChatService {
  constructor(private readonly aiProvider: AiProvider) {}

  streamChat(request: ChatStreamRequest, signal?: AbortSignal) {
    return this.aiProvider.streamChat(request, signal);
  }
}
