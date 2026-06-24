import type { WebSearchResponse, WebSearchResult } from '../types/search.js';

interface DuckDuckGoTopic {
  FirstURL?: string;
  Text?: string;
  Result?: string;
  Name?: string;
  Topics?: DuckDuckGoTopic[];
}

interface DuckDuckGoResponse {
  AbstractText?: string;
  AbstractURL?: string;
  Heading?: string;
  RelatedTopics?: DuckDuckGoTopic[];
}

const MAX_SEARCH_RESULTS = 5;
const FETCH_TIMEOUT_MS = 8000;

const cityCoordinates = [
  { names: ['北京', '北京市', 'beijing'], latitude: 39.9042, longitude: 116.4074 },
  { names: ['上海', '上海市', 'shanghai'], latitude: 31.2304, longitude: 121.4737 },
  { names: ['广州', '广州市', 'guangzhou'], latitude: 23.1291, longitude: 113.2644 },
  { names: ['深圳', '深圳市', 'shenzhen'], latitude: 22.5431, longitude: 114.0579 },
  { names: ['杭州', '杭州市', 'hangzhou'], latitude: 30.2741, longitude: 120.1551 },
  { names: ['成都', '成都市', 'chengdu'], latitude: 30.5728, longitude: 104.0668 },
  { names: ['重庆', '重庆市', 'chongqing'], latitude: 29.563, longitude: 106.5516 },
  { names: ['武汉', '武汉市', 'wuhan'], latitude: 30.5928, longitude: 114.3055 },
  { names: ['西安', '西安市', "xi'an", 'xian'], latitude: 34.3416, longitude: 108.9398 },
  { names: ['南京', '南京市', 'nanjing'], latitude: 32.0603, longitude: 118.7969 },
  { names: ['天津', '天津市', 'tianjin'], latitude: 39.3434, longitude: 117.3616 },
  { names: ['苏州', '苏州市', 'suzhou'], latitude: 31.2989, longitude: 120.5853 },
  { names: ['长沙', '长沙市', 'changsha'], latitude: 28.2282, longitude: 112.9388 },
  { names: ['郑州', '郑州市', 'zhengzhou'], latitude: 34.7466, longitude: 113.6254 },
  { names: ['青岛', '青岛市', 'qingdao'], latitude: 36.0671, longitude: 120.3826 },
  { names: ['沈阳', '沈阳市', 'shenyang'], latitude: 41.8057, longitude: 123.4315 },
  { names: ['大连', '大连市', 'dalian'], latitude: 38.914, longitude: 121.6147 },
  { names: ['厦门', '厦门市', 'xiamen'], latitude: 24.4798, longitude: 118.0894 },
];

interface OpenMeteoCurrent {
  time?: string;
  temperature_2m?: number;
  relative_humidity_2m?: number;
  apparent_temperature?: number;
  precipitation?: number;
  rain?: number;
  weather_code?: number;
  wind_speed_10m?: number;
  wind_direction_10m?: number;
}

interface OpenMeteoResponse {
  current?: OpenMeteoCurrent;
  current_units?: Record<string, string>;
}

export async function searchWeb(query: string, signal?: AbortSignal): Promise<WebSearchResponse> {
  const normalizedQuery = query.trim();
  if (!normalizedQuery) {
    return { query: normalizedQuery, results: [] };
  }

  const weather = await tryWeatherSearch(normalizedQuery, signal);
  if (weather) {
    return weather;
  }

  const providers = [searchDuckDuckGo, searchBaidu];
  for (const provider of providers) {
    const response = await runProvider(provider, normalizedQuery, signal);
    if (response?.results.length) {
      return response;
    }
  }

  throw new Error('联网搜索服务暂时不可用，请稍后重试。');
}

async function searchDuckDuckGo(query: string, signal?: AbortSignal): Promise<WebSearchResponse> {
  const url = new URL('https://api.duckduckgo.com/');
  url.searchParams.set('q', query);
  url.searchParams.set('format', 'json');
  url.searchParams.set('no_redirect', '1');
  url.searchParams.set('no_html', '1');
  url.searchParams.set('skip_disambig', '1');

  const response = await fetchWithTimeout(url, {
    headers: {
      Accept: 'application/json',
    },
    signal,
  });

  if (!response.ok) {
    throw new Error('联网搜索服务暂时不可用，请稍后重试。');
  }

  const payload = (await response.json()) as DuckDuckGoResponse;
  return {
    query,
    results: normalizeResults(payload),
  };
}

async function searchBaidu(query: string, signal?: AbortSignal): Promise<WebSearchResponse> {
  const url = new URL('https://www.baidu.com/s');
  url.searchParams.set('wd', query);

  const response = await fetchWithTimeout(url, {
    headers: {
      Accept: 'text/html,application/xhtml+xml',
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36',
    },
    signal,
  });

  if (!response.ok) {
    throw new Error('百度搜索服务暂时不可用。');
  }

  const html = await response.text();
  return {
    query,
    results: parseBaiduResults(html),
  };
}

async function tryWeatherSearch(query: string, signal?: AbortSignal): Promise<WebSearchResponse | undefined> {
  if (!isWeatherQuery(query)) {
    return undefined;
  }

  const city = cityCoordinates.find((item) => item.names.some((name) => query.toLowerCase().includes(name)));
  if (!city) {
    return undefined;
  }

  return runProvider(async () => {
    const url = new URL('https://api.open-meteo.com/v1/forecast');
    url.searchParams.set('latitude', String(city.latitude));
    url.searchParams.set('longitude', String(city.longitude));
    url.searchParams.set(
      'current',
      'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,weather_code,wind_speed_10m,wind_direction_10m',
    );
    url.searchParams.set('timezone', 'Asia/Shanghai');

    const response = await fetchWithTimeout(url, {
      headers: {
        Accept: 'application/json',
      },
      signal,
    });

    if (!response.ok) {
      throw new Error('天气服务暂时不可用。');
    }

    const payload = (await response.json()) as OpenMeteoResponse;
    const current = payload.current;
    if (!current) {
      return { query, results: [] };
    }

    const cityName = city.names[0];
    const temperatureUnit = payload.current_units?.temperature_2m ?? '°C';
    const windUnit = payload.current_units?.wind_speed_10m ?? 'km/h';
    const precipitationUnit = payload.current_units?.precipitation ?? 'mm';
    const snippet = [
      `${cityName}当前天气：${weatherCodeToText(current.weather_code)}`,
      current.temperature_2m !== undefined ? `气温 ${current.temperature_2m}${temperatureUnit}` : undefined,
      current.apparent_temperature !== undefined ? `体感 ${current.apparent_temperature}${temperatureUnit}` : undefined,
      current.relative_humidity_2m !== undefined ? `湿度 ${current.relative_humidity_2m}%` : undefined,
      current.precipitation !== undefined ? `降水 ${current.precipitation}${precipitationUnit}` : undefined,
      current.wind_speed_10m !== undefined ? `风速 ${current.wind_speed_10m}${windUnit}` : undefined,
      current.time ? `更新时间 ${current.time}` : undefined,
    ]
      .filter(Boolean)
      .join('，');

    return {
      query,
      results: [
        {
          title: `${cityName}实时天气`,
          url: url.toString(),
          snippet,
        },
      ],
    };
  }, query, signal);
}

async function runProvider(
  provider: (query: string, signal?: AbortSignal) => Promise<WebSearchResponse>,
  query: string,
  signal?: AbortSignal,
) {
  try {
    return await provider(query, signal);
  } catch {
    return undefined;
  }
}

async function fetchWithTimeout(input: URL, init: RequestInit) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  const parentSignal = init.signal;

  if (parentSignal) {
    if (parentSignal.aborted) {
      controller.abort();
    } else {
      parentSignal.addEventListener('abort', () => controller.abort(), { once: true });
    }
  }

  try {
    return await fetch(input, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
}

function normalizeResults(payload: DuckDuckGoResponse) {
  const results: WebSearchResult[] = [];

  if (payload.AbstractText && payload.AbstractURL) {
    results.push({
      title: payload.Heading || '搜索摘要',
      url: payload.AbstractURL,
      snippet: payload.AbstractText,
    });
  }

  for (const topic of flattenTopics(payload.RelatedTopics ?? [])) {
    if (!topic.FirstURL || !topic.Text) {
      continue;
    }

    results.push({
      title: getTitleFromTopic(topic),
      url: topic.FirstURL,
      snippet: topic.Text,
    });

    if (results.length >= MAX_SEARCH_RESULTS) {
      break;
    }
  }

  return dedupeResults(results).slice(0, MAX_SEARCH_RESULTS);
}

function flattenTopics(topics: DuckDuckGoTopic[]): DuckDuckGoTopic[] {
  return topics.flatMap((topic) => (topic.Topics ? flattenTopics(topic.Topics) : [topic]));
}

function getTitleFromTopic(topic: DuckDuckGoTopic) {
  if (topic.Name) {
    return topic.Name;
  }

  return topic.Text?.split(' - ')[0]?.slice(0, 80) || '搜索结果';
}

function dedupeResults(results: WebSearchResult[]) {
  const seenUrls = new Set<string>();
  return results.filter((result) => {
    if (seenUrls.has(result.url)) {
      return false;
    }

    seenUrls.add(result.url);
    return true;
  });
}

function isWeatherQuery(query: string) {
  return /天气|气温|降雨|降水|下雨|下雪|温度|weather/i.test(query);
}

function parseBaiduResults(html: string) {
  const results: WebSearchResult[] = [];
  const resultBlocks = html.match(/<div[^>]+class="[^"]*(?:result|c-container)[^"]*"[\s\S]*?(?=<div[^>]+class="[^"]*(?:result|c-container)|<\/body>)/gi) ?? [];

  for (const block of resultBlocks) {
    const titleMatch = block.match(/<h3[\s\S]*?<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?<\/h3>/i);
    if (!titleMatch) {
      continue;
    }

    const title = cleanHtml(titleMatch[2]);
    const url = decodeHtml(titleMatch[1]);
    const snippet = cleanHtml(block.replace(titleMatch[0], '')).slice(0, 220);
    if (!title || !url || !snippet) {
      continue;
    }

    results.push({
      title,
      url,
      snippet,
    });

    if (results.length >= MAX_SEARCH_RESULTS) {
      break;
    }
  }

  return dedupeResults(results).slice(0, MAX_SEARCH_RESULTS);
}

function cleanHtml(value: string) {
  return decodeHtml(
    value
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim(),
  );
}

function decodeHtml(value: string) {
  return value
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function weatherCodeToText(code?: number) {
  if (code === undefined) {
    return '天气状况未知';
  }

  if (code === 0) return '晴';
  if ([1, 2, 3].includes(code)) return '多云';
  if ([45, 48].includes(code)) return '有雾';
  if ([51, 53, 55, 56, 57].includes(code)) return '毛毛雨';
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return '有雨';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return '有雪';
  if ([95, 96, 99].includes(code)) return '雷雨';
  return '天气状况未知';
}
