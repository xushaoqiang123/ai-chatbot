import multipart from '@fastify/multipart';
import type { FastifyInstance } from 'fastify';
import {
  createKnowledgeBaseHandler,
  listKnowledgeBases,
  removeKnowledgeBase,
  removeKnowledgeDocument,
  uploadKnowledgeDocument,
} from '../controllers/knowledge-base.controller.js';

export async function knowledgeBaseRoutes(app: FastifyInstance) {
  await app.register(multipart);

  app.get('/', listKnowledgeBases);
  app.post('/', createKnowledgeBaseHandler);
  app.delete('/:knowledgeBaseId', removeKnowledgeBase);
  app.post('/:knowledgeBaseId/documents', uploadKnowledgeDocument);
  app.delete('/:knowledgeBaseId/documents/:documentId', removeKnowledgeDocument);
}
