import { constants } from 'node:fs';
import { access, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';

const dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(dirname, '..', '..', '..');

const mimeTypes: Record<string, string> = {
  '.css': 'text/css; charset=utf-8',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

export async function registerStaticClient(app: FastifyInstance, clientDistDir: string) {
  const rootDir = path.resolve(repoRoot, clientDistDir);
  const indexPath = path.join(rootDir, 'index.html');

  await access(indexPath, constants.R_OK);

  app.get('/*', async (request, reply) => {
    const url = new URL(request.url, 'http://localhost');

    if (url.pathname.startsWith('/api/')) {
      return reply.status(404).send({ message: 'Not found' });
    }

    const requestedPath = decodeURIComponent(url.pathname);
    const safeRelativePath = requestedPath.replace(/^\/+/, '');
    const resolvedPath = path.resolve(rootDir, safeRelativePath);
    const isInsideRoot = resolvedPath === rootDir || resolvedPath.startsWith(`${rootDir}${path.sep}`);

    if (!isInsideRoot) {
      return reply.status(403).send({ message: 'Forbidden' });
    }

    const filePath = await resolveStaticFile(resolvedPath, indexPath);

    if (!filePath) {
      return reply.status(404).send({ message: 'Not found' });
    }

    const extension = path.extname(filePath).toLowerCase();
    const contentType = mimeTypes[extension] ?? 'application/octet-stream';
    const content = await readFile(filePath);

    return reply
      .header('Cache-Control', filePath === indexPath ? 'no-cache' : 'public, max-age=31536000, immutable')
      .type(contentType)
      .send(content);
  });
}

async function resolveStaticFile(resolvedPath: string, indexPath: string) {
  try {
    const fileStat = await stat(resolvedPath);

    if (fileStat.isFile()) {
      return resolvedPath;
    }
  } catch {
    // Fall through to SPA fallback or 404.
  }

  if (path.extname(resolvedPath)) {
    return undefined;
  }

  return indexPath;
}
