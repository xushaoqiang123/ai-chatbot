import type { ChatRole, ChatStreamEvent } from './chat.types';

interface ChatStreamRequest {
  conversationId: string;
  messages: Array<{
    role: ChatRole;
    content: string;
  }>;
  modelConfig: {
    provider: 'deepseek';
    apiKey?: string;
    model: string;
    temperature: number;
    maxTokens?: number;
    systemPrompt?: string;
  };
  collaboration?: {
    enabled: boolean;
  };
}

export async function streamChat(
  request: ChatStreamRequest,
  signal: AbortSignal,
  onEvent: (event: ChatStreamEvent) => void,
) {
  const response = await fetch('/api/chat/stream', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
    signal,
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  if (!response.body) {
    throw new Error('聊天服务没有返回内容，请稍后重试。');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      if (!line.startsWith('data: ')) {
        continue;
      }

      const payload = line.slice(6).trim();
      if (!payload) {
        continue;
      }

      onEvent(JSON.parse(payload) as ChatStreamEvent);
    }
  }
}

async function readErrorMessage(response: Response) {
  try {
    const payload = (await response.json()) as { message?: string };
    return payload.message ?? '聊天服务暂时不可用。';
  } catch {
    return '聊天服务暂时不可用。';
  }
}
