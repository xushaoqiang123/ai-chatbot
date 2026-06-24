import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createId } from '../../lib/id/createId';
import type { PromptTemplate } from './prompt.types';

const builtInTemplates: PromptTemplate[] = [
  {
    id: 'summary-default',
    title: '总结这段文字',
    description: '提炼要点和结论',
    content: '请总结这段文字，提炼核心观点、关键事实和结论：\n\n',
    category: 'summary',
    createdAt: '2026-06-23T00:00:00.000Z',
    isBuiltIn: true,
  },
  {
    id: 'translation-default',
    title: '翻译为中文',
    description: '保留原意，表达自然',
    content: '请将以下内容翻译为自然流畅的中文：\n\n',
    category: 'translation',
    createdAt: '2026-06-23T00:00:00.000Z',
    isBuiltIn: true,
  },
  {
    id: 'writing-default',
    title: '优化这段文案',
    description: '提升清晰度和说服力',
    content: '请优化以下文案，使表达更清晰、自然、有说服力：\n\n',
    category: 'writing',
    createdAt: '2026-06-23T00:00:00.000Z',
    isBuiltIn: true,
  },
  {
    id: 'coding-default',
    title: '解释这段代码',
    description: '说明逻辑和潜在问题',
    content: '请解释以下代码的作用、核心逻辑和可能的问题：\n\n',
    category: 'coding',
    createdAt: '2026-06-23T00:00:00.000Z',
    isBuiltIn: true,
  },
];

interface PromptTemplateInput {
  title: string;
  description?: string;
  content: string;
}

interface PromptState {
  customTemplates: PromptTemplate[];
  templates: PromptTemplate[];
  addTemplate: (input: PromptTemplateInput) => void;
  updateTemplate: (templateId: string, input: PromptTemplateInput) => void;
  deleteTemplate: (templateId: string) => void;
}

function mergeTemplates(customTemplates: PromptTemplate[]) {
  return [...builtInTemplates, ...customTemplates];
}

export const usePromptStore = create<PromptState>()(
  persist(
    (set, get) => ({
      customTemplates: [],
      templates: builtInTemplates,
      addTemplate: (input) => {
        const template: PromptTemplate = {
          id: createId(),
          title: input.title.trim(),
          description: input.description?.trim(),
          content: input.content.trim(),
          category: 'custom',
          createdAt: new Date().toISOString(),
        };

        if (!template.title || !template.content) {
          return;
        }

        const customTemplates = [template, ...get().customTemplates];
        set({ customTemplates, templates: mergeTemplates(customTemplates) });
      },
      updateTemplate: (templateId, input) => {
        const customTemplates = get().customTemplates.map((template) =>
          template.id === templateId
            ? {
                ...template,
                title: input.title.trim(),
                description: input.description?.trim(),
                content: input.content.trim(),
              }
            : template,
        );
        set({ customTemplates, templates: mergeTemplates(customTemplates) });
      },
      deleteTemplate: (templateId) => {
        const customTemplates = get().customTemplates.filter((template) => template.id !== templateId);
        set({ customTemplates, templates: mergeTemplates(customTemplates) });
      },
    }),
    {
      name: 'ai-chatbot-prompt-templates',
      partialize: (state) => ({
        customTemplates: state.customTemplates,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.templates = mergeTemplates(state.customTemplates);
        }
      },
    },
  ),
);
