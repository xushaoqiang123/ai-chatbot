import { z } from 'zod';

export const chatRoleSchema = z.enum(['user', 'assistant', 'system']);

export const chatStreamRequestSchema = z.object({
  conversationId: z.string().min(1),
  messages: z
    .array(
      z.object({
        role: chatRoleSchema,
        content: z.string().min(1),
      }),
    )
    .min(1),
  modelConfig: z.object({
    provider: z.literal('deepseek'),
    apiKey: z.string().optional(),
    model: z.string().min(1),
    temperature: z.number().min(0).max(2),
    maxTokens: z.number().int().positive().optional(),
    systemPrompt: z.string().optional(),
  }),
  collaboration: z
    .object({
      enabled: z.boolean(),
    })
    .optional(),
});
