import type { FastifyReply, FastifyRequest } from 'fastify';
import { parseDocument } from '../services/document.service.js';

const MAX_FILE_SIZE = 10 * 1024 * 1024;

export async function uploadDocument(request: FastifyRequest, reply: FastifyReply) {
  const file = await request.file({
    limits: {
      fileSize: MAX_FILE_SIZE,
      files: 1,
    },
  });

  if (!file) {
    reply.status(400).send({ message: '请选择要上传的文件。' });
    return;
  }

  try {
    const buffer = await file.toBuffer();
    const parsedDocument = await parseDocument({
      fileName: file.filename,
      mimeType: file.mimetype,
      buffer,
    });

    reply.send(parsedDocument);
  } catch (error) {
    request.log.error(error);
    reply.status(400).send({
      message: error instanceof Error ? error.message : '文件解析失败，请换一个文件重试。',
    });
  }
}
