import { buildApp } from './app.js';
import { env } from './config/env.js';

const app = await buildApp();

try {
  await app.listen({ port: env.SERVER_PORT, host: '0.0.0.0' });
  app.log.info(`Server listening on http://localhost:${env.SERVER_PORT}`);
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
