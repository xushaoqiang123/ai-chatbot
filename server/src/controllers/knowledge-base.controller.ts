import type { FastifyReply, FastifyRequest } from 'fastify';
import { AuthError, getUserFromToken } from '../services/auth.service.js';
import { createKnowledgeBaseSchema } from '../schemas/knowledge-base.schema.js';
import {
  addKnowledgeDocument,
  createKnowledgeBase,
  deleteKnowledgeBase,
  deleteKnowledgeDocument,
  getKnowledgeBases,
} from '../repositories/knowledge-base.repository.js';
import { parseDocument } from '../services/document.service.js';

export async function listKnowledgeBases(request: FastifyRequest, reply: FastifyReply) {
  try {
    const user = await getAuthenticatedUser(request);
    reply.send({ knowledgeBases: await getKnowledgeBases(user.id) });
  } catch (error) {
    sendKnowledgeBaseError(error, reply);
  }
}

export async function createKnowledgeBaseHandler(request: FastifyRequest, reply: FastifyReply) {
  try {
    const user = await getAuthenticatedUser(request);
    const parsed = createKnowledgeBaseSchema.safeParse(request.body);
    if (!parsed.success) {
      reply.status(400).send({ message: '知识库名称不正确。' });
      return;
    }

    reply.send({
      knowledgeBase: await createKnowledgeBase(user.id, parsed.data.name, parsed.data.description),
    });
  } catch (error) {
    sendKnowledgeBaseError(error, reply);
  }
}

export async function removeKnowledgeBase(request: FastifyRequest, reply: FastifyReply) {
  try {
    const user = await getAuthenticatedUser(request);
    const { knowledgeBaseId } = request.params as { knowledgeBaseId?: string };
    if (!knowledgeBaseId) {
      reply.status(400).send({ message: '缺少知识库 ID。' });
      return;
    }

    await deleteKnowledgeBase(user.id, knowledgeBaseId);
    reply.send({ ok: true });
  } catch (error) {
    sendKnowledgeBaseError(error, reply);
  }
}

export async function uploadKnowledgeDocument(request: FastifyRequest, reply: FastifyReply) {
  try {
    const user = await getAuthenticatedUser(request);
    const { knowledgeBaseId } = request.params as { knowledgeBaseId?: string };
    if (!knowledgeBaseId) {
      reply.status(400).send({ message: '缺少知识库 ID。' });
      return;
    }

    const file = await request.file({
      limits: {
        fileSize: 10 * 1024 * 1024,
        files: 1,
      },
    });
    if (!file) {
      reply.status(400).send({ message: '请选择要上传的文件。' });
      return;
    }

    const parsedDocument = await parseDocument({
      fileName: file.filename,
      mimeType: file.mimetype,
      buffer: await file.toBuffer(),
    });
    const knowledgeBase = await addKnowledgeDocument(user.id, knowledgeBaseId, parsedDocument);
    reply.send({ knowledgeBase });
  } catch (error) {
    sendKnowledgeBaseError(error, reply);
  }
}

export async function removeKnowledgeDocument(request: FastifyRequest, reply: FastifyReply) {
  try {
    const user = await getAuthenticatedUser(request);
    const { knowledgeBaseId, documentId } = request.params as {
      knowledgeBaseId?: string;
      documentId?: string;
    };
    if (!knowledgeBaseId || !documentId) {
      reply.status(400).send({ message: '缺少知识库或文档 ID。' });
      return;
    }

    reply.send({ knowledgeBase: await deleteKnowledgeDocument(user.id, knowledgeBaseId, documentId) });
  } catch (error) {
    sendKnowledgeBaseError(error, reply);
  }
}

async function getAuthenticatedUser(request: FastifyRequest) {
  const authorization = request.headers.authorization;
  const token = authorization?.startsWith('Bearer ') ? authorization.slice('Bearer '.length) : undefined;
  return getUserFromToken(token);
}

function sendKnowledgeBaseError(error: unknown, reply: FastifyReply) {
  if (error instanceof AuthError) {
    reply.status(error.statusCode).send({ message: error.message });
    return;
  }

  reply.status(400).send({
    message: error instanceof Error ? error.message : '知识库服务暂时不可用，请稍后重试。',
  });
}
