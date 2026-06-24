import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { searchWeb } from './search.service';
import type { WebSearchResponse } from './search.types';

interface SearchState {
  isWebSearchEnabled: boolean;
  searchStatus: 'idle' | 'searching' | 'done' | 'error';
  searchError?: string;
  latestSearch?: WebSearchResponse;
  setWebSearchEnabled: (isWebSearchEnabled: boolean) => void;
  runSearch: (query: string, signal?: AbortSignal) => Promise<WebSearchResponse | undefined>;
  clearSearchState: () => void;
}

export const useSearchStore = create<SearchState>()(
  persist(
    (set) => ({
      isWebSearchEnabled: false,
      searchStatus: 'idle',
      searchError: undefined,
      latestSearch: undefined,
      setWebSearchEnabled: (isWebSearchEnabled) => set({ isWebSearchEnabled }),
      runSearch: async (query, signal) => {
        set({ searchStatus: 'searching', searchError: undefined });
        try {
          const latestSearch = await searchWeb(query, signal);
          set({ latestSearch, searchStatus: 'done' });
          return latestSearch;
        } catch (error) {
          const searchError = error instanceof Error ? error.message : '联网搜索失败，请稍后重试。';
          set({ searchError, searchStatus: 'error' });
          return undefined;
        }
      },
      clearSearchState: () => set({ searchStatus: 'idle', searchError: undefined, latestSearch: undefined }),
    }),
    {
      name: 'ai-chatbot-web-search',
      partialize: (state) => ({
        isWebSearchEnabled: state.isWebSearchEnabled,
      }),
    },
  ),
);
