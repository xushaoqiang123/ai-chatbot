import 'dotenv/config';

export const env = {
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
  CLIENT_DIST_DIR: process.env.CLIENT_DIST_DIR ?? 'client/dist',
  DATA_DIR: process.env.DATA_DIR,
  DEEPSEEK_API_KEY: process.env.DEEPSEEK_API_KEY ?? '',
  DEEPSEEK_BASE_URL: process.env.DEEPSEEK_BASE_URL ?? 'https://api.deepseek.com',
  DEEPSEEK_MODEL: process.env.DEEPSEEK_MODEL ?? 'deepseek-v4-flash',
  AUTH_SECRET: process.env.AUTH_SECRET ?? 'dev-only-change-me',
  SERVE_CLIENT: process.env.SERVE_CLIENT === 'true',
  SERVER_PORT: Number(process.env.SERVER_PORT ?? 3001),
};
