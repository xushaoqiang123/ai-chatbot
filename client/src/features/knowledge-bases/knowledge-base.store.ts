import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useAuthStore } from '../auth/auth.store';
import {
  createKnowledgeBaseRequest,
  deleteKnowledgeBaseRequest,
  deleteKnowledgeDocumentRequest,
  listKnowledgeBases,
  uploadKnowledgeDocumentRequest,
} from './knowledge-base.service';
import type { KnowledgeBase } from './knowledge-base.types';

interface KnowledgeBaseState {
  knowledgeBases: KnowledgeBase[];
  activeKnowledgeBaseId?: string;
  isLoading: boolean;
  isUploading: boolean;
  error?: string;
  load: () => Promise<void>;
  createKnowledgeBase: (name: string, description?: string) => Promise<void>;
  deleteKnowledgeBase: (knowledgeBaseId: string) => Promise<void>;
  uploadDocument: (knowledgeBaseId: string, file: File) => Promise<void>;
  deleteDocument: (knowledgeBaseId: string, documentId: string) => Promise<void>;
  setActiveKnowledgeBaseId: (knowledgeBaseId?: string) => void;
}

export const useKnowledgeBaseStore = create<KnowledgeBaseState>()(
  persist(
    (set) => ({
      knowledgeBases: [],
      activeKnowledgeBaseId: undefined,
      isLoading: false,
      isUploading: false,
      error: undefined,
      load: async () => {
        const token = useAuthStore.getState().token;
        if (!token) {
          return;
        }

        set({ isLoading: true, error: undefined });
        try {
          const response = await listKnowledgeBases(token);
          set({ knowledgeBases: response.knowledgeBases });
        } catch (error) {
          set({ error: error instanceof Error ? error.message : '知识库加载失败。' });
        } finally {
          set({ isLoading: false });
        }
      },
      createKnowledgeBase: async (name, description) => {
        const token = useAuthStore.getState().token;
        if (!token) {
          return;
        }

        try {
          const response = await createKnowledgeBaseRequest(token, name, description);
          set((state) => ({
            knowledgeBases: [response.knowledgeBase, ...state.knowledgeBases],
            activeKnowledgeBaseId: response.knowledgeBase.id,
            error: undefined,
          }));
        } catch (error) {
          set({ error: error instanceof Error ? error.message : '知识库创建失败。' });
        }
      },
      deleteKnowledgeBase: async (knowledgeBaseId) => {
        const token = useAuthStore.getState().token;
        if (!token) {
          return;
        }

        try {
          await deleteKnowledgeBaseRequest(token, knowledgeBaseId);
          set((state) => ({
            knowledgeBases: state.knowledgeBases.filter((item) => item.id !== knowledgeBaseId),
            activeKnowledgeBaseId:
              state.activeKnowledgeBaseId === knowledgeBaseId ? undefined : state.activeKnowledgeBaseId,
          }));
        } catch (error) {
          set({ error: error instanceof Error ? error.message : '知识库删除失败。' });
        }
      },
      uploadDocument: async (knowledgeBaseId, file) => {
        const token = useAuthStore.getState().token;
        if (!token) {
          return;
        }

        set({ isUploading: true, error: undefined });
        try {
          const response = await uploadKnowledgeDocumentRequest(token, knowledgeBaseId, file);
          replaceKnowledgeBase(response.knowledgeBase, set);
        } catch (error) {
          set({ error: error instanceof Error ? error.message : '知识库文档上传失败。' });
        } finally {
          set({ isUploading: false });
        }
      },
      deleteDocument: async (knowledgeBaseId, documentId) => {
        const token = useAuthStore.getState().token;
        if (!token) {
          return;
        }

        try {
          const response = await deleteKnowledgeDocumentRequest(token, knowledgeBaseId, documentId);
          replaceKnowledgeBase(response.knowledgeBase, set);
        } catch (error) {
          set({ error: error instanceof Error ? error.message : '知识库文档删除失败。' });
        }
      },
      setActiveKnowledgeBaseId: (knowledgeBaseId) => set({ activeKnowledgeBaseId: knowledgeBaseId }),
    }),
    {
      name: 'ai-chatbot-active-knowledge-base',
      partialize: (state) => ({ activeKnowledgeBaseId: state.activeKnowledgeBaseId }),
    },
  ),
);

function replaceKnowledgeBase(
  knowledgeBase: KnowledgeBase,
  set: (partial: Partial<KnowledgeBaseState> | ((state: KnowledgeBaseState) => Partial<KnowledgeBaseState>)) => void,
) {
  set((state) => ({
    knowledgeBases: state.knowledgeBases.map((item) => (item.id === knowledgeBase.id ? knowledgeBase : item)),
    error: undefined,
  }));
}
