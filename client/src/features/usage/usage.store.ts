import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface UsageRecord {
  id: string;
  conversationId: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
  createdAt: string;
}

interface UsageLimitCheck {
  allowed: boolean;
  reason?: string;
}

interface UsageState {
  records: UsageRecord[];
  monthlyBudgetUsd?: number;
  singleRequestTokenLimit?: number;
  isCostControlEnabled: boolean;
  setMonthlyBudgetUsd: (monthlyBudgetUsd?: number) => void;
  setSingleRequestTokenLimit: (singleRequestTokenLimit?: number) => void;
  setCostControlEnabled: (isCostControlEnabled: boolean) => void;
  checkBeforeRequest: (inputTokens: number) => UsageLimitCheck;
  recordUsage: (input: {
    conversationId: string;
    model: string;
    inputText: string;
    outputText: string;
  }) => UsageRecord;
  clearRecords: () => void;
  getCurrentMonthSummary: () => UsageSummary;
}

export interface UsageSummary {
  requestCount: number;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
}

const maxRecords = 1000;

const modelPricingUsdPerMillionTokens: Record<string, { input: number; output: number }> = {
  'deepseek-v4-flash': { input: 0.07, output: 0.27 },
  'deepseek-v4-pro': { input: 0.27, output: 1.1 },
  'deepseek-chat': { input: 0.27, output: 1.1 },
  'deepseek-reasoner': { input: 0.55, output: 2.19 },
};

const fallbackPricing = { input: 0.27, output: 1.1 };

export const useUsageStore = create<UsageState>()(
  persist(
    (set, get) => ({
      records: [],
      monthlyBudgetUsd: undefined,
      singleRequestTokenLimit: 8000,
      isCostControlEnabled: false,
      setMonthlyBudgetUsd: (monthlyBudgetUsd) => set({ monthlyBudgetUsd }),
      setSingleRequestTokenLimit: (singleRequestTokenLimit) => set({ singleRequestTokenLimit }),
      setCostControlEnabled: (isCostControlEnabled) => set({ isCostControlEnabled }),
      checkBeforeRequest: (inputTokens) => {
        const state = get();
        if (!state.isCostControlEnabled) {
          return { allowed: true };
        }

        if (state.singleRequestTokenLimit && inputTokens > state.singleRequestTokenLimit) {
          return {
            allowed: false,
            reason: `本次上下文预计约 ${inputTokens} tokens，已超过单次限制 ${state.singleRequestTokenLimit} tokens。`,
          };
        }

        if (state.monthlyBudgetUsd) {
          const summary = getCurrentMonthSummary(state.records);
          if (summary.estimatedCostUsd >= state.monthlyBudgetUsd) {
            return {
              allowed: false,
              reason: `本月估算费用已达到 $${formatCost(state.monthlyBudgetUsd)} 预算，请提高预算或清理用量记录后再继续。`,
            };
          }
        }

        return { allowed: true };
      },
      recordUsage: ({ conversationId, model, inputText, outputText }) => {
        const inputTokens = estimateTokens(inputText);
        const outputTokens = estimateTokens(outputText);
        const estimatedCostUsd = estimateCostUsd(model, inputTokens, outputTokens);
        const record: UsageRecord = {
          id: crypto.randomUUID(),
          conversationId,
          model,
          inputTokens,
          outputTokens,
          totalTokens: inputTokens + outputTokens,
          estimatedCostUsd,
          createdAt: new Date().toISOString(),
        };

        set((state) => ({
          records: [record, ...state.records].slice(0, maxRecords),
        }));

        return record;
      },
      clearRecords: () => set({ records: [] }),
      getCurrentMonthSummary: () => getCurrentMonthSummary(get().records),
    }),
    {
      name: 'ai-chatbot-usage',
      partialize: (state) => ({
        records: state.records,
        monthlyBudgetUsd: state.monthlyBudgetUsd,
        singleRequestTokenLimit: state.singleRequestTokenLimit,
        isCostControlEnabled: state.isCostControlEnabled,
      }),
    },
  ),
);

export function estimateTokens(text: string) {
  const normalizedText = text.trim();
  if (!normalizedText) {
    return 0;
  }

  const cjkMatches = normalizedText.match(/[\u3400-\u9fff]/g)?.length ?? 0;
  const latinWords = normalizedText.match(/[A-Za-z0-9_]+/g)?.length ?? 0;
  const otherChars = normalizedText.replace(/[\u3400-\u9fffA-Za-z0-9_\s]/g, '').length;

  return Math.max(1, Math.ceil(cjkMatches * 1.1 + latinWords * 1.35 + otherChars * 0.6));
}

export function estimateCostUsd(model: string, inputTokens: number, outputTokens: number) {
  const pricing = modelPricingUsdPerMillionTokens[model] ?? fallbackPricing;
  return (inputTokens / 1_000_000) * pricing.input + (outputTokens / 1_000_000) * pricing.output;
}

export function formatCost(cost: number) {
  return cost < 0.01 && cost > 0 ? cost.toFixed(6) : cost.toFixed(4);
}

export function getCurrentMonthSummary(records: UsageRecord[]): UsageSummary {
  const currentMonth = new Date().toISOString().slice(0, 7);
  const currentMonthRecords = records.filter((record) => record.createdAt.slice(0, 7) === currentMonth);

  return currentMonthRecords.reduce<UsageSummary>(
    (summary, record) => ({
      requestCount: summary.requestCount + 1,
      inputTokens: summary.inputTokens + record.inputTokens,
      outputTokens: summary.outputTokens + record.outputTokens,
      totalTokens: summary.totalTokens + record.totalTokens,
      estimatedCostUsd: summary.estimatedCostUsd + record.estimatedCostUsd,
    }),
    {
      requestCount: 0,
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
      estimatedCostUsd: 0,
    },
  );
}
