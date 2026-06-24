export type ChatRole = 'user' | 'assistant' | 'system';

export interface ChatMessage {
  id: string;
  conversationId: string;
  role: ChatRole;
  content: string;
  createdAt: string;
  updatedAt?: string;
  status: 'sending' | 'streaming' | 'done' | 'error';
  errorMessage?: string;
}

export interface Conversation {
  id: string;
  workspaceId?: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface ChatStreamEvent {
  type: 'start' | 'delta' | 'done' | 'error';
  messageId?: string;
  content?: string;
  message?: string;
  finishReason?: string;
}
