import type { FastifyInstance } from 'fastify';
import {
  listConversations,
  removeConversation,
  syncConversations,
  upsertConversation,
} from '../controllers/conversation.controller.js';

export async function conversationRoutes(app: FastifyInstance) {
  app.get('/', listConversations);
  app.post('/sync', syncConversations);
  app.put('/:conversationId', upsertConversation);
  app.delete('/:conversationId', removeConversation);
}
