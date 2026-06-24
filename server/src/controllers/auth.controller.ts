import type { FastifyReply, FastifyRequest } from 'fastify';
import { authCredentialSchema } from '../schemas/auth.schema.js';
import { AuthError, getUserFromToken, loginUser, registerUser } from '../services/auth.service.js';

export async function register(request: FastifyRequest, reply: FastifyReply) {
  const parsed = authCredentialSchema.safeParse(request.body);
  if (!parsed.success) {
    reply.status(400).send({ message: '注册信息不正确。' });
    return;
  }

  try {
    reply.send(await registerUser(parsed.data.username, parsed.data.password));
  } catch (error) {
    sendAuthError(error, reply);
  }
}

export async function login(request: FastifyRequest, reply: FastifyReply) {
  const parsed = authCredentialSchema.safeParse(request.body);
  if (!parsed.success) {
    reply.status(400).send({ message: '登录信息不正确。' });
    return;
  }

  try {
    reply.send(await loginUser(parsed.data.username, parsed.data.password));
  } catch (error) {
    sendAuthError(error, reply);
  }
}

export async function me(request: FastifyRequest, reply: FastifyReply) {
  try {
    const token = getBearerToken(request.headers.authorization);
    reply.send({ user: await getUserFromToken(token) });
  } catch (error) {
    sendAuthError(error, reply);
  }
}

function getBearerToken(authorization?: string) {
  if (!authorization?.startsWith('Bearer ')) {
    return undefined;
  }

  return authorization.slice('Bearer '.length);
}

function sendAuthError(error: unknown, reply: FastifyReply) {
  if (error instanceof AuthError) {
    reply.status(error.statusCode).send({ message: error.message });
    return;
  }

  reply.status(500).send({ message: '账号服务暂时不可用，请稍后重试。' });
}
