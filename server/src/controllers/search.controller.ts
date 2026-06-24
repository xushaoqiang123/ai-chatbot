import type { FastifyReply, FastifyRequest } from 'fastify';
import { searchWeb } from '../services/search.service.js';

export async function webSearch(request: FastifyRequest, reply: FastifyReply) {
  const query = (request.query as { q?: string }).q?.trim() ?? '';

  if (!query) {
    reply.status(400).send({ message: '请输入搜索关键词。' });
    return;
  }

  try {
    reply.send(await searchWeb(query));
  } catch (error) {
    request.log.error(error);
    reply.status(502).send({
      message: error instanceof Error ? error.message : '联网搜索失败，请稍后重试。',
    });
  }
}
