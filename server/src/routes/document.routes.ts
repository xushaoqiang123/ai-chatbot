import multipart from '@fastify/multipart';
import type { FastifyInstance } from 'fastify';
import { uploadDocument } from '../controllers/document.controller.js';

export async function documentRoutes(app: FastifyInstance) {
  await app.register(multipart);

  app.post('/upload', uploadDocument);
}
