import type { FastifyReply, FastifyRequest } from 'fastify';
import { AuthError, getUserFromToken } from '../services/auth.service.js';
import {
  deleteUserConversation,
  getUserConversations,
  saveUserConversation,
  syncUserConversations,
} from '../repositories/conversation.repository.js';
import { conversationSchema, syncConversationsSchema } from '../schemas/conversation.schema.js';

export async function listConversations(request: FastifyRequest, reply: FastifyReply) {
  try {
    const user = await getAuthenticatedUser(request);
    reply.send({ conversations: await getUserConversations(user.id) });
  } catch (error) {
    sendConversationError(error, reply);
  }
}

export async function syncConversations(request: FastifyRequest, reply: FastifyReply) {
  try {
    const user = await getAuthenticatedUser(request);
    const parsed = syncConversationsSchema.safeParse(request.body);
    if (!parsed.success) {
      reply.status(400).send({ message: '同步数据格式不正确。' });
      return;
    }

    reply.send({
      conversations: await syncUserConversations(user.id, parsed.data.conversations),
    });
  } catch (error) {
    sendConversationError(error, reply);
  }
}

export async function upsertConversation(request: FastifyRequest, reply: FastifyReply) {
  try {
    const user = await getAuthenticatedUser(request);
    const parsed = conversationSchema.safeParse(request.body);
    if (!parsed.success) {
      reply.status(400).send({ message: '会话数据格式不正确。' });
      return;
    }

    await saveUserConversation(user.id, parsed.data);
    reply.send({ conversation: parsed.data });
  } catch (error) {
    sendConversationError(error, reply);
  }
}

export async function removeConversation(request: FastifyRequest, reply: FastifyReply) {
  try {
    const user = await getAuthenticatedUser(request);
    const conversationId = (request.params as { conversationId?: string }).conversationId;
    if (!conversationId) {
      reply.status(400).send({ message: '缺少会话 ID。' });
      return;
    }

    await deleteUserConversation(user.id, conversationId);
    reply.send({ ok: true });
  } catch (error) {
    sendConversationError(error, reply);
  }
}

async function getAuthenticatedUser(request: FastifyRequest) {
  const authorization = request.headers.authorization;
  const token = authorization?.startsWith('Bearer ') ? authorization.slice('Bearer '.length) : undefined;
  return getUserFromToken(token);
}

function sendConversationError(error: unknown, reply: FastifyReply) {
  if (error instanceof AuthError) {
    reply.status(error.statusCode).send({ message: error.message });
    return;
  }

  reply.status(500).send({ message: '会话同步服务暂时不可用，请稍后重试。' });
}
