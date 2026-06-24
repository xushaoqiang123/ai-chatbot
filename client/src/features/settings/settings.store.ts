import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { applyTheme, type AppTheme } from '../../lib/theme/applyTheme';
import type { DeepSeekModelOption, ModelCapability } from './model.types';

const builtInModels: DeepSeekModelOption[] = [
  {
    id: 'deepseek-v4-flash',
    label: 'deepseek-v4-flash',
    description: 'DeepSeek 新版极速模型，适合日常聊天、总结、翻译和轻量代码辅助。',
    capabilities: ['chat', 'fast'],
    isBuiltIn: true,
  },
  {
    id: 'deepseek-v4-pro',
    label: 'deepseek-v4-pro',
    description: 'DeepSeek 新版高质量模型，适合更复杂的分析、写作和代码任务。',
    capabilities: ['chat', 'reasoning', 'pro'],
    isBuiltIn: true,
  },
  {
    id: 'deepseek-chat',
    label: 'deepseek-chat',
    description: '旧版兼容模型，对应非思考模式，官方提示将于 2026-07-24 废弃。',
    capabilities: ['chat', 'legacy'],
    isBuiltIn: true,
    deprecatedAt: '2026-07-24T15:59:00.000Z',
  },
  {
    id: 'deepseek-reasoner',
    label: 'deepseek-reasoner',
    description: '旧版兼容推理模型，对应思考模式，官方提示将于 2026-07-24 废弃。',
    capabilities: ['reasoning', 'legacy'],
    isBuiltIn: true,
    deprecatedAt: '2026-07-24T15:59:00.000Z',
  },
];

interface SettingsState {
  apiKey: string;
  model: string;
  customModels: DeepSeekModelOption[];
  modelOptions: DeepSeekModelOption[];
  theme: AppTheme;
  temperature: number;
  maxTokens?: number;
  systemPrompt: string;
  setApiKey: (apiKey: string) => void;
  setModel: (model: string) => void;
  addCustomModel: (input: {
    id: string;
    label?: string;
    description?: string;
    capabilities: ModelCapability[];
  }) => void;
  updateCustomModel: (
    modelId: string,
    input: {
      id: string;
      label?: string;
      description?: string;
      capabilities: ModelCapability[];
    },
  ) => void;
  deleteCustomModel: (modelId: string) => void;
  setTheme: (theme: AppTheme) => void;
  setTemperature: (temperature: number) => void;
  setMaxTokens: (maxTokens?: number) => void;
  setSystemPrompt: (systemPrompt: string) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      apiKey: '',
      model: 'deepseek-v4-flash',
      customModels: [],
      modelOptions: builtInModels,
      theme: 'system',
      temperature: 0.7,
      maxTokens: 2048,
      systemPrompt: '你是一个简洁、准确、友好的 AI 聊天助手。',
      setApiKey: (apiKey) => set({ apiKey }),
      setModel: (model) => set({ model }),
      addCustomModel: (input) => {
        const id = input.id.trim();
        if (!id) {
          return;
        }

        const customModel: DeepSeekModelOption = {
          id,
          label: input.label?.trim() || id,
          description: input.description?.trim() || '自定义 DeepSeek 模型。',
          capabilities: normalizeCapabilities(input.capabilities),
          isBuiltIn: false,
        };

        const customModels = [
          customModel,
          ...getUniqueCustomModels(useSettingsStore.getState().customModels, id),
        ];
        set({ customModels, modelOptions: mergeModelOptions(customModels) });
      },
      updateCustomModel: (modelId, input) => {
        const id = input.id.trim();
        if (!id) {
          return;
        }

        const customModels = useSettingsStore.getState().customModels.map((modelOption) =>
          modelOption.id === modelId
            ? {
                ...modelOption,
                id,
                label: input.label?.trim() || id,
                description: input.description?.trim() || '自定义 DeepSeek 模型。',
                capabilities: normalizeCapabilities(input.capabilities),
              }
            : modelOption,
        );

        set((state) => ({
          customModels,
          modelOptions: mergeModelOptions(customModels),
          model: state.model === modelId ? id : state.model,
        }));
      },
      deleteCustomModel: (modelId) => {
        const customModels = useSettingsStore
          .getState()
          .customModels.filter((modelOption) => modelOption.id !== modelId);
        set((state) => ({
          customModels,
          modelOptions: mergeModelOptions(customModels),
          model: state.model === modelId ? 'deepseek-v4-flash' : state.model,
        }));
      },
      setTheme: (theme) => {
        applyTheme(theme);
        set({ theme });
      },
      setTemperature: (temperature) => set({ temperature }),
      setMaxTokens: (maxTokens) => set({ maxTokens }),
      setSystemPrompt: (systemPrompt) => set({ systemPrompt }),
    }),
    {
      name: 'ai-chatbot-settings',
      partialize: (state) => ({
        apiKey: state.apiKey,
        model: state.model,
        customModels: state.customModels,
        theme: state.theme,
        temperature: state.temperature,
        maxTokens: state.maxTokens,
        systemPrompt: state.systemPrompt,
      }),
      onRehydrateStorage: () => (state) => {
        applyTheme(state?.theme ?? 'system');
        if (state) {
          state.modelOptions = mergeModelOptions(state.customModels ?? []);
        }
      },
    },
  ),
);

function mergeModelOptions(customModels: DeepSeekModelOption[]) {
  return [...builtInModels, ...customModels];
}

function getUniqueCustomModels(customModels: DeepSeekModelOption[], incomingModelId: string) {
  return customModels.filter((modelOption) => modelOption.id !== incomingModelId);
}

function normalizeCapabilities(capabilities: ModelCapability[]) {
  return capabilities.length > 0 ? capabilities : (['custom'] satisfies ModelCapability[]);
}
