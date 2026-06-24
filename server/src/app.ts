import cors from '@fastify/cors';
import Fastify from 'fastify';
import { authRoutes } from './routes/auth.routes.js';
import { env } from './config/env.js';
import { chatRoutes } from './routes/chat.routes.js';
import { conversationRoutes } from './routes/conversation.routes.js';
import { documentRoutes } from './routes/document.routes.js';
import { healthRoutes } from './routes/health.routes.js';
import { knowledgeBaseRoutes } from './routes/knowledge-base.routes.js';
import { searchRoutes } from './routes/search.routes.js';
import { registerStaticClient } from './utils/static-client.js';

export async function buildApp() {
  const app = Fastify({
    logger: true,
  });

  await app.register(cors, {
    origin: [env.CLIENT_ORIGIN, /^http:\/\/localhost:\d+$/, /^http:\/\/127\.0\.0\.1:\d+$/],
  });

  await app.register(healthRoutes, { prefix: '/api' });
  await app.register(authRoutes, { prefix: '/api/auth' });
  await app.register(chatRoutes, { prefix: '/api/chat' });
  await app.register(conversationRoutes, { prefix: '/api/conversations' });
  await app.register(documentRoutes, { prefix: '/api/documents' });
  await app.register(knowledgeBaseRoutes, { prefix: '/api/knowledge-bases' });
  await app.register(searchRoutes, { prefix: '/api/search' });

  if (env.SERVE_CLIENT) {
    await registerStaticClient(app, env.CLIENT_DIST_DIR);
  }

  app.setErrorHandler((error, _request, reply) => {
    app.log.error(error);
    reply.status(500).send({
      message: '服务暂时不可用，请稍后重试。',
    });
  });

  return app;
}
