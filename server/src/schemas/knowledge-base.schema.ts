import { z } from 'zod';

export const createKnowledgeBaseSchema = z.object({
  name: z.string().min(1).max(40),
  description: z.string().max(200).optional(),
});
