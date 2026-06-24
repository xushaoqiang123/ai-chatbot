import type { z } from 'zod';
import type { chatStreamRequestSchema } from '../schemas/chat.schema.js';

export type ChatRole = 'user' | 'assistant' | 'system';

export type ChatStreamRequest = z.infer<typeof chatStreamRequestSchema>;

export type ChatStreamEvent =
  | { type: 'start'; messageId: string }
  | { type: 'delta'; content: string }
  | { type: 'done'; finishReason?: string }
  | { type: 'error'; message: string };
