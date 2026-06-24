import type { FastifyInstance } from 'fastify';
import { streamChat } from '../controllers/chat.controller.js';

export async function chatRoutes(app: FastifyInstance) {
  app.post('/stream', streamChat);
}
