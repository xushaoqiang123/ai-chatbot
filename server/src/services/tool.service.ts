import { searchWeb } from './search.service.js';

export type ToolName = 'get_current_datetime' | 'get_weather' | 'web_search';

export interface ToolDefinition {
  type: 'function';
  function: {
    name: ToolName;
    description: string;
    parameters: {
      type: 'object';
      properties: Record<string, unknown>;
      required?: string[];
    };
  };
}

interface ToolCall {
  id: string;
  function: {
    name: string;
    arguments?: string;
  };
}

const defaultTimeZone = 'Asia/Shanghai';

export const toolDefinitions: ToolDefinition[] = [
  {
    type: 'function',
    function: {
      name: 'get_current_datetime',
      description: '获取当前日期、星期和时间。适用于询问今天几号、星期几、当前时间等问题。',
      parameters: {
        type: 'object',
        properties: {
          timezone: {
            type: 'string',
            description: 'IANA 时区名称，默认 Asia/Shanghai。',
          },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_weather',
      description: '查询指定城市的实时天气摘要。适用于天气、气温、降雨、风速等问题。',
      parameters: {
        type: 'object',
        properties: {
          city: {
            type: 'string',
            description: '要查询天气的城市或地区，例如 北京、上海、广西贵港。',
          },
        },
        required: ['city'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'web_search',
      description: '联网搜索公开网页信息。适用于最新资料、新闻、事件、资料查询等问题。',
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: '搜索关键词。',
          },
        },
        required: ['query'],
      },
    },
  },
];

export function shouldEnableTools(userContent: string) {
  return /今天|日期|几号|星期|时间|几点|天气|气温|降雨|降水|下雨|下雪|温度|搜索|联网|查询|查一下|最新|新闻|资料|weather/i.test(
    userContent,
  );
}

export async function executeToolCall(toolCall: ToolCall, signal?: AbortSignal) {
  const name = toolCall.function.name as ToolName;
  const args = parseToolArguments(toolCall.function.arguments);

  try {
    if (name === 'get_current_datetime') {
      return stringifyToolResult(getCurrentDatetime(String(args.timezone || defaultTimeZone)));
    }

    if (name === 'get_weather') {
      const city = String(args.city || '').trim();
      if (!city) {
        return stringifyToolResult({ error: '缺少城市名称，无法查询天气。' });
      }

      return stringifyToolResult(await searchWeb(`${city} 天气`, signal));
    }

    if (name === 'web_search') {
      const query = String(args.query || '').trim();
      if (!query) {
        return stringifyToolResult({ error: '缺少搜索关键词，无法联网搜索。' });
      }

      return stringifyToolResult(await searchWeb(query, signal));
    }

    return stringifyToolResult({ error: `未知工具：${toolCall.function.name}` });
  } catch {
    return stringifyToolResult({ error: '工具调用失败，请稍后重试或换一种问法。' });
  }
}

function getCurrentDatetime(timezone: string) {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat('zh-CN', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  return {
    timezone,
    iso: now.toISOString(),
    display: formatter.format(now),
  };
}

function parseToolArguments(value?: string) {
  if (!value) {
    return {};
  }

  try {
    return JSON.parse(value) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function stringifyToolResult(value: unknown) {
  return JSON.stringify(value, null, 2);
}
