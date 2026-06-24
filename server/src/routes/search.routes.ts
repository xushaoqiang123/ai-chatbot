import type { FastifyInstance } from 'fastify';
import { webSearch } from '../controllers/search.controller.js';

export async function searchRoutes(app: FastifyInstance) {
  app.get('/', webSearch);
}
