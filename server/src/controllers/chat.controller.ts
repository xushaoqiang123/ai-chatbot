import type { FastifyReply, FastifyRequest } from 'fastify';
import { ChatService } from '../services/chat.service.js';
import { chatStreamRequestSchema } from '../schemas/chat.schema.js';
import { DeepSeekProvider } from '../providers/deepseek.provider.js';

const chatService = new ChatService(new DeepSeekProvider());

export async function streamChat(request: FastifyRequest, reply: FastifyReply) {
  const parsed = chatStreamRequestSchema.safeParse(request.body);

  if (!parsed.success) {
    reply.status(400).send({
      message: '请求参数不正确。',
      issues: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const abortController = new AbortController();

  reply.raw.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
  });

  request.raw.on('aborted', () => {
    abortController.abort();
    request.log.info('Client aborted chat request.');
  });

  reply.raw.on('close', () => {
    if (!reply.raw.writableEnded) {
      abortController.abort();
      request.log.info('Client closed chat stream.');
    }
  });

  try {
    for await (const event of chatService.streamChat(parsed.data, abortController.signal)) {
      if (abortController.signal.aborted) {
        break;
      }

      reply.raw.write(`data: ${JSON.stringify(event)}\n\n`);
    }
  } catch (error) {
    if (!abortController.signal.aborted) {
      request.log.error(error);
      reply.raw.write(
        `data: ${JSON.stringify({ type: 'error', message: '聊天服务异常，请稍后重试。' })}\n\n`,
      );
    }
  }

  if (!reply.raw.destroyed && !reply.raw.writableEnded) {
    reply.raw.end();
  }
}
