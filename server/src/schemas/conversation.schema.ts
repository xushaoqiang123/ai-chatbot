import { z } from 'zod';

const chatMessageSchema = z.object({
  id: z.string().min(1),
  conversationId: z.string().min(1),
  role: z.enum(['user', 'assistant', 'system']),
  content: z.string(),
  createdAt: z.string().min(1),
  updatedAt: z.string().optional(),
  status: z.enum(['sending', 'streaming', 'done', 'error']),
  errorMessage: z.string().optional(),
});

export const conversationSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
  messages: z.array(chatMessageSchema),
});

export const syncConversationsSchema = z.object({
  conversations: z.array(conversationSchema),
});
