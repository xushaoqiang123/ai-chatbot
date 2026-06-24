import type { WebSearchResponse } from './search.types';

export async function searchWeb(query: string, signal?: AbortSignal) {
  const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return (await response.json()) as WebSearchResponse;
}

async function readErrorMessage(response: Response) {
  try {
    const payload = (await response.json()) as { message?: string };
    return payload.message ?? '联网搜索失败，请稍后重试。';
  } catch {
    return '联网搜索失败，请稍后重试。';
  }
}
