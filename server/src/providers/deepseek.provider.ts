import { env } from '../config/env.js';
import type { AiProvider } from './ai-provider.interface.js';
import type { ChatStreamEvent, ChatStreamRequest } from '../types/chat.js';
import { executeToolCall, shouldEnableTools, toolDefinitions } from '../services/tool.service.js';

interface DeepSeekStreamChunk {
  choices?: Array<{
    delta?: {
      content?: string;
    };
    finish_reason?: string;
  }>;
  error?: {
    message?: string;
  };
}

interface DeepSeekMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content?: string | null;
  tool_call_id?: string;
  tool_calls?: DeepSeekToolCall[];
}

interface DeepSeekToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments?: string;
  };
}

interface DeepSeekCompletion {
  choices?: Array<{
    message?: DeepSeekMessage;
    finish_reason?: string;
  }>;
  error?: {
    message?: string;
  };
}

const collaborationAgents = [
  {
    name: '需求分析 Agent',
    prompt: '你是需求分析 Agent。请从用户真实意图、目标、约束和隐含需求角度分析问题，给出关键判断。保持简洁。',
  },
  {
    name: '方案设计 Agent',
    prompt: '你是方案设计 Agent。请从可执行方案、步骤、技术路线和落地细节角度提出建议。保持简洁。',
  },
  {
    name: '风险审查 Agent',
    prompt: '你是风险审查 Agent。请从错误风险、边界场景、遗漏点和验证方式角度审查问题。保持简洁。',
  },
];

export class DeepSeekProvider implements AiProvider {
  async *streamChat(request: ChatStreamRequest, signal?: AbortSignal): AsyncIterable<ChatStreamEvent> {
    const apiKey = request.modelConfig.apiKey || env.DEEPSEEK_API_KEY;

    if (!apiKey) {
      yield {
        type: 'error',
        message: '请先配置 DeepSeek API Key。',
      };
      return;
    }

    const messages = buildMessages(request);
    if (request.collaboration?.enabled) {
      yield* this.streamCollaborativeChat(request, messages, apiKey, signal);
      return;
    }

    const latestUserMessage = [...request.messages].reverse().find((message) => message.role === 'user');
    if (latestUserMessage && shouldEnableTools(latestUserMessage.content)) {
      yield* this.streamChatWithTools(request, messages, apiKey, signal);
      return;
    }

    yield* this.streamCompletion(request, messages, apiKey, signal);
  }

  private async *streamCollaborativeChat(
    request: ChatStreamRequest,
    messages: DeepSeekMessage[],
    apiKey: string,
    signal?: AbortSignal,
  ): AsyncIterable<ChatStreamEvent> {
    const reports = await Promise.all(
      collaborationAgents.map(async (agent) => {
        const response = await this.createCompletion(
          request,
          [
            {
              role: 'system',
              content: agent.prompt,
            },
            ...messages,
          ],
          apiKey,
          {},
          signal,
        );

        return {
          name: agent.name,
          content: response.ok ? response.message.content || '未给出有效观点。' : '该 Agent 暂时无法完成分析。',
        };
      }),
    );

    if (signal?.aborted) {
      return;
    }

    const collaborationSummary = reports
      .map((report) => `【${report.name}】\n${report.content}`)
      .join('\n\n---\n\n');
    const finalMessages: DeepSeekMessage[] = [
      ...messages,
      {
        role: 'system',
        content: `以下是多个 Agent 的协作分析结果。请综合这些观点，给用户输出一个结构清晰、直接可用的最终回答。不要机械复述每个 Agent 的名字，除非用户要求展示分工。\n\n${collaborationSummary}`,
      },
    ];

    yield* this.streamCompletion(request, finalMessages, apiKey, signal);
  }

  private async *streamChatWithTools(
    request: ChatStreamRequest,
    messages: DeepSeekMessage[],
    apiKey: string,
    signal?: AbortSignal,
  ): AsyncIterable<ChatStreamEvent> {
    const firstResponse = await this.createCompletion(
      request,
      messages,
      apiKey,
      {
        tools: toolDefinitions,
        tool_choice: 'auto',
      },
      signal,
    );

    if (!firstResponse.ok) {
      yield* this.streamCompletion(request, messages, apiKey, signal);
      return;
    }

    const assistantMessage = firstResponse.message;
    const toolCalls = assistantMessage.tool_calls ?? [];
    if (toolCalls.length === 0) {
      yield* streamText(assistantMessage.content || '');
      return;
    }

    const toolMessages: DeepSeekMessage[] = [];
    for (const toolCall of toolCalls.slice(0, 3)) {
      if (signal?.aborted) {
        return;
      }

      toolMessages.push({
        role: 'tool',
        tool_call_id: toolCall.id,
        content: await executeToolCall(toolCall, signal),
      });
    }

    const finalMessages = [
      ...messages,
      {
        ...assistantMessage,
        content: assistantMessage.content || null,
      },
      ...toolMessages,
    ];

    yield* this.streamCompletion(request, finalMessages, apiKey, signal);
  }

  private async createCompletion(
    request: ChatStreamRequest,
    messages: DeepSeekMessage[],
    apiKey: string,
    extraBody: Record<string, unknown>,
    signal?: AbortSignal,
  ): Promise<
    | { ok: true; message: DeepSeekMessage }
    | { ok: false; event: Extract<ChatStreamEvent, { type: 'error' }> }
  > {
    let response: Response;

    try {
      response = await fetch(`${env.DEEPSEEK_BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: request.modelConfig.model || env.DEEPSEEK_MODEL,
          messages,
          temperature: request.modelConfig.temperature,
          max_tokens: request.modelConfig.maxTokens,
          stream: false,
          ...extraBody,
        }),
        signal,
      });
    } catch (error) {
      if (isAbortError(error)) {
        return { ok: false, event: { type: 'error', message: '已停止生成。' } };
      }

      return { ok: false, event: { type: 'error', message: '无法连接 DeepSeek 服务，请检查网络后重试。' } };
    }

    if (!response.ok) {
      return { ok: false, event: { type: 'error', message: await getDeepSeekErrorMessage(response) } };
    }

    const payload = (await response.json()) as DeepSeekCompletion;
    const errorMessage = payload.error?.message;
    if (errorMessage) {
      return { ok: false, event: { type: 'error', message: errorMessage } };
    }

    const message = payload.choices?.[0]?.message;
    if (!message) {
      return { ok: false, event: { type: 'error', message: 'DeepSeek 没有返回可用内容，请稍后重试。' } };
    }

    return { ok: true, message };
  }

  private async *streamCompletion(
    request: ChatStreamRequest,
    messages: DeepSeekMessage[],
    apiKey: string,
    signal?: AbortSignal,
  ): AsyncIterable<ChatStreamEvent> {
    let response: Response;

    try {
      response = await fetch(`${env.DEEPSEEK_BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: request.modelConfig.model || env.DEEPSEEK_MODEL,
          messages,
          temperature: request.modelConfig.temperature,
          max_tokens: request.modelConfig.maxTokens,
          stream: true,
        }),
        signal,
      });
    } catch (error) {
      if (isAbortError(error)) {
        return;
      }

      yield {
        type: 'error',
        message: '无法连接 DeepSeek 服务，请检查网络后重试。',
      };
      return;
    }

    if (!response.ok || !response.body) {
      const message = await getDeepSeekErrorMessage(response);
      yield {
        type: 'error',
        message,
      };
      return;
    }

    yield { type: 'start', messageId: crypto.randomUUID() };

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      if (signal?.aborted) {
        await reader.cancel();
        return;
      }

      let result: ReadableStreamReadResult<Uint8Array>;

      try {
        result = await reader.read();
      } catch (error) {
        if (isAbortError(error) || signal?.aborted) {
          return;
        }

        yield {
          type: 'error',
          message: '读取 DeepSeek 回复时出现网络异常。',
        };
        return;
      }

      const { done, value } = result;
      if (done) {
        break;
      }

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data: ')) {
          continue;
        }

        const payload = trimmed.slice(6);
        if (payload === '[DONE]') {
          yield { type: 'done' };
          return;
        }

        let parsed: DeepSeekStreamChunk;

        try {
          parsed = JSON.parse(payload) as DeepSeekStreamChunk;
        } catch {
          yield {
            type: 'error',
            message: 'DeepSeek 返回内容解析失败，请稍后重试。',
          };
          return;
        }
        const errorMessage = parsed.error?.message;
        if (errorMessage) {
          yield { type: 'error', message: errorMessage };
          return;
        }

        const delta = parsed.choices?.[0]?.delta?.content;
        if (delta) {
          yield { type: 'delta', content: delta };
        }

        const finishReason = parsed.choices?.[0]?.finish_reason;
        if (finishReason) {
          yield { type: 'done', finishReason };
          return;
        }
      }
    }

    yield { type: 'done' };
  }
}

async function* streamText(content: string): AsyncIterable<ChatStreamEvent> {
  yield { type: 'start', messageId: crypto.randomUUID() };

  if (!content) {
    yield { type: 'done' };
    return;
  }

  const chunkSize = 12;
  for (let index = 0; index < content.length; index += chunkSize) {
    yield { type: 'delta', content: content.slice(index, index + chunkSize) };
  }

  yield { type: 'done' };
}

async function getDeepSeekErrorMessage(response: Response) {
  const fallback = 'DeepSeek 服务暂时不可用，请稍后重试。';

  let rawMessage = '';
  try {
    const payload = (await response.json()) as { error?: { message?: string } };
    rawMessage = payload.error?.message ?? '';
  } catch {
    rawMessage = '';
  }

  if (response.status === 401 || response.status === 403) {
    return 'DeepSeek API Key 无效或没有权限，请检查设置页中的 API Key。';
  }

  if (response.status === 402) {
    return 'DeepSeek 账户余额不足或额度受限，请检查账户状态。';
  }

  if (response.status === 404) {
    return 'DeepSeek 模型不存在或当前账号无权限，请切换模型后重试。';
  }

  if (response.status === 429) {
    return 'DeepSeek 请求过于频繁或触发限流，请稍后再试。';
  }

  if (response.status >= 500) {
    return 'DeepSeek 服务暂时异常，请稍后重试。';
  }

  return rawMessage || fallback;
}

function isAbortError(error: unknown) {
  return error instanceof DOMException && error.name === 'AbortError';
}

function buildMessages(request: ChatStreamRequest): DeepSeekMessage[] {
  const artifactInstruction = buildArtifactInstruction(request);
  const systemMessages = [
    request.modelConfig.systemPrompt,
    artifactInstruction,
  ].filter(Boolean);
  const messages = systemMessages.length > 0
    ? [{ role: 'system' as const, content: systemMessages.join('\n\n') }, ...request.messages]
    : request.messages;

  return messages.slice(-20);
}

function buildArtifactInstruction(request: ChatStreamRequest) {
  const latestUserMessage = [...request.messages].reverse().find((message) => message.role === 'user');
  if (!latestUserMessage || !isHtmlArtifactRequest(latestUserMessage.content)) {
    return '';
  }

  return [
    '当用户要求生成 HTML、网页、3D 页面、Canvas、Three.js、粒子交互或可视化页面时：',
    '1. 必须输出一个完整、可直接保存运行的单文件 HTML。',
    '2. 必须包含 <!doctype html>、<html>、<head>、<style>、<body>、<script> 和所有闭合标签。',
    '3. 不要只输出片段，不要省略 CSS 或 JavaScript，不要用“此处省略”。',
    '4. 如果使用外部库，优先使用 CDN script 标签，并确保 HTML 文件仍可直接打开。',
    '5. 把完整代码放在一个 ```html 代码块中，代码块结束前必须完整闭合。',
  ].join('\n');
}

function isHtmlArtifactRequest(content: string) {
  return /html|网页|页面|网站|3d|three\.js|canvas|粒子|交互|可视化/i.test(content);
}
