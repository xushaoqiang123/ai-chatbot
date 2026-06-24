import { Link } from 'react-router-dom';
import { useMemo, useState } from 'react';
import { ArrowLeft, Brain, Pencil, Plus, Trash2 } from 'lucide-react';
import { useSettingsStore } from '../features/settings/settings.store';
import { usePromptStore } from '../features/prompts/prompt.store';
import { formatCost, getCurrentMonthSummary, useUsageStore } from '../features/usage/usage.store';
import type { ModelCapability } from '../features/settings/model.types';

export function SettingsPage() {
  const apiKey = useSettingsStore((state) => state.apiKey);
  const model = useSettingsStore((state) => state.model);
  const modelOptions = useSettingsStore((state) => state.modelOptions);
  const customModels = useSettingsStore((state) => state.customModels);
  const theme = useSettingsStore((state) => state.theme);
  const temperature = useSettingsStore((state) => state.temperature);
  const maxTokens = useSettingsStore((state) => state.maxTokens);
  const systemPrompt = useSettingsStore((state) => state.systemPrompt);
  const setApiKey = useSettingsStore((state) => state.setApiKey);
  const setModel = useSettingsStore((state) => state.setModel);
  const addCustomModel = useSettingsStore((state) => state.addCustomModel);
  const updateCustomModel = useSettingsStore((state) => state.updateCustomModel);
  const deleteCustomModel = useSettingsStore((state) => state.deleteCustomModel);
  const setTheme = useSettingsStore((state) => state.setTheme);
  const setTemperature = useSettingsStore((state) => state.setTemperature);
  const setMaxTokens = useSettingsStore((state) => state.setMaxTokens);
  const setSystemPrompt = useSettingsStore((state) => state.setSystemPrompt);
  const templates = usePromptStore((state) => state.templates);
  const addTemplate = usePromptStore((state) => state.addTemplate);
  const updateTemplate = usePromptStore((state) => state.updateTemplate);
  const deleteTemplate = usePromptStore((state) => state.deleteTemplate);
  const usageRecords = useUsageStore((state) => state.records);
  const monthlyBudgetUsd = useUsageStore((state) => state.monthlyBudgetUsd);
  const singleRequestTokenLimit = useUsageStore((state) => state.singleRequestTokenLimit);
  const isCostControlEnabled = useUsageStore((state) => state.isCostControlEnabled);
  const setMonthlyBudgetUsd = useUsageStore((state) => state.setMonthlyBudgetUsd);
  const setSingleRequestTokenLimit = useUsageStore((state) => state.setSingleRequestTokenLimit);
  const setCostControlEnabled = useUsageStore((state) => state.setCostControlEnabled);
  const clearUsageRecords = useUsageStore((state) => state.clearRecords);
  const [editingTemplateId, setEditingTemplateId] = useState<string | undefined>();
  const [templateTitle, setTemplateTitle] = useState('');
  const [templateDescription, setTemplateDescription] = useState('');
  const [templateContent, setTemplateContent] = useState('');
  const [editingModelId, setEditingModelId] = useState<string | undefined>();
  const [customModelId, setCustomModelId] = useState('');
  const [customModelLabel, setCustomModelLabel] = useState('');
  const [customModelDescription, setCustomModelDescription] = useState('');
  const [customModelCapabilities, setCustomModelCapabilities] = useState<ModelCapability[]>(['custom']);

  const editingTemplate = templates.find((template) => template.id === editingTemplateId);
  const currentModelOption = modelOptions.find((option) => option.id === model);
  const editingModel = customModels.find((option) => option.id === editingModelId);
  const usageSummary = useMemo(() => getCurrentMonthSummary(usageRecords), [usageRecords]);
  const budgetUsagePercent = monthlyBudgetUsd
    ? Math.min(100, Math.round((usageSummary.estimatedCostUsd / monthlyBudgetUsd) * 100))
    : 0;

  function resetTemplateForm() {
    setEditingTemplateId(undefined);
    setTemplateTitle('');
    setTemplateDescription('');
    setTemplateContent('');
  }

  function resetModelForm() {
    setEditingModelId(undefined);
    setCustomModelId('');
    setCustomModelLabel('');
    setCustomModelDescription('');
    setCustomModelCapabilities(['custom']);
  }

  function toggleCapability(capability: ModelCapability) {
    setCustomModelCapabilities((capabilities) =>
      capabilities.includes(capability)
        ? capabilities.filter((item) => item !== capability)
        : [...capabilities, capability],
    );
  }

  return (
    <main className="h-screen overflow-y-auto bg-chat-bg px-4 py-6 dark:bg-gray-950">
      <section className="mx-auto max-w-2xl rounded-xl bg-white p-5 shadow-sm dark:bg-gray-900">
        <Link className="mb-5 inline-flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300" to="/">
          <ArrowLeft size={16} />
          返回聊天
        </Link>
        <h1 className="text-xl font-semibold text-gray-950 dark:text-gray-50">设置</h1>
        <div className="mt-6 space-y-5">
          <label className="block">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-200">DeepSeek API Key</span>
            <input
              className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-950 outline-none focus:border-green-500 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-50"
              placeholder="sk-..."
              type="password"
              value={apiKey}
              onChange={(event) => setApiKey(event.target.value)}
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-200">模型</span>
            <select
              className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-950 outline-none focus:border-green-500 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-50"
              value={model}
              onChange={(event) => setModel(event.target.value)}
            >
              {modelOptions.map((modelOption) => (
                <option key={modelOption.id} value={modelOption.id}>
                  {modelOption.label}
                </option>
              ))}
            </select>
          </label>
          {currentModelOption && (
            <div className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-medium text-gray-950 dark:text-gray-50">{currentModelOption.label}</h2>
                {currentModelOption.capabilities.map((capability) => (
                  <span
                    className="rounded-full bg-green-50 px-2 py-0.5 text-xs text-green-700 dark:bg-green-500/15 dark:text-green-300"
                    key={capability}
                  >
                    {getCapabilityLabel(capability)}
                  </span>
                ))}
              </div>
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{currentModelOption.description}</p>
              {currentModelOption.deprecatedAt && (
                <p className="mt-2 text-sm text-yellow-700 dark:text-yellow-300">
                  兼容旧模型，官方提示将在 2026-07-24 废弃，建议迁移到 v4 模型。
                </p>
              )}
            </div>
          )}
          <section className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
            <div className="flex items-center gap-2">
              <Brain size={18} className="text-green-600" />
              <h2 className="text-base font-semibold text-gray-950 dark:text-gray-50">DeepSeek 模型扩展</h2>
            </div>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              当 DeepSeek 发布新模型时，可在这里添加模型 ID，并为它标注能力。
            </p>
            <form
              className="mt-4 space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                const input = {
                  id: customModelId,
                  label: customModelLabel,
                  description: customModelDescription,
                  capabilities: customModelCapabilities,
                };

                if (editingModelId) {
                  updateCustomModel(editingModelId, input);
                } else {
                  addCustomModel(input);
                }

                resetModelForm();
              }}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-950 outline-none focus:border-green-500 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-50"
                  placeholder="模型 ID，例如 deepseek-v5"
                  value={customModelId}
                  onChange={(event) => setCustomModelId(event.target.value)}
                />
                <input
                  className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-950 outline-none focus:border-green-500 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-50"
                  placeholder="显示名称，可选"
                  value={customModelLabel}
                  onChange={(event) => setCustomModelLabel(event.target.value)}
                />
              </div>
              <textarea
                className="min-h-20 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-950 outline-none focus:border-green-500 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-50"
                placeholder="模型说明，可选"
                value={customModelDescription}
                onChange={(event) => setCustomModelDescription(event.target.value)}
              />
              <div className="flex flex-wrap gap-2">
                {(['chat', 'reasoning', 'fast', 'pro', 'custom'] as ModelCapability[]).map((capability) => (
                  <button
                    className={`rounded-full border px-3 py-1 text-sm ${
                      customModelCapabilities.includes(capability)
                        ? 'border-green-500 bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-300'
                        : 'border-gray-300 text-gray-600 dark:border-gray-700 dark:text-gray-300'
                    }`}
                    key={capability}
                    type="button"
                    onClick={() => toggleCapability(capability)}
                  >
                    {getCapabilityLabel(capability)}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  className="inline-flex items-center gap-2 rounded-lg bg-green-500 px-4 py-2 text-sm font-medium text-white hover:bg-green-600 disabled:bg-gray-300"
                  disabled={!customModelId.trim()}
                  type="submit"
                >
                  <Plus size={16} />
                  {editingModel ? '保存模型' : '添加模型'}
                </button>
                {editingModel && (
                  <button
                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                    type="button"
                    onClick={resetModelForm}
                  >
                    取消编辑
                  </button>
                )}
              </div>
            </form>
            {customModels.length > 0 && (
              <div className="mt-4 space-y-2">
                {customModels.map((customModel) => (
                  <div
                    className="flex items-start justify-between gap-3 rounded-lg border border-gray-200 p-3 dark:border-gray-800"
                    key={customModel.id}
                  >
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-medium text-gray-950 dark:text-gray-50">
                        {customModel.label}
                      </h3>
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{customModel.id}</p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <button
                        className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
                        type="button"
                        onClick={() => {
                          setEditingModelId(customModel.id);
                          setCustomModelId(customModel.id);
                          setCustomModelLabel(customModel.label);
                          setCustomModelDescription(customModel.description);
                          setCustomModelCapabilities(customModel.capabilities);
                        }}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600 dark:text-gray-300 dark:hover:bg-red-500/15 dark:hover:text-red-300"
                        type="button"
                        onClick={() => {
                          if (window.confirm('确定删除这个自定义模型吗？')) {
                            deleteCustomModel(customModel.id);
                          }
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
          <label className="block">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-200">主题</span>
            <select
              className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-950 outline-none focus:border-green-500 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-50"
              value={theme}
              onChange={(event) => setTheme(event.target.value as 'light' | 'dark' | 'system')}
            >
              <option value="system">跟随系统</option>
              <option value="light">浅色</option>
              <option value="dark">深色</option>
            </select>
          </label>
          <label className="block">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-200">
              temperature：{temperature}
            </span>
            <input
              className="mt-2 w-full accent-green-500"
              max={2}
              min={0}
              step={0.1}
              type="range"
              value={temperature}
              onChange={(event) => setTemperature(Number(event.target.value))}
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-200">max tokens</span>
            <input
              className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-950 outline-none focus:border-green-500 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-50"
              min={1}
              type="number"
              value={maxTokens ?? ''}
              onChange={(event) =>
                setMaxTokens(event.target.value ? Number(event.target.value) : undefined)
              }
            />
          </label>
          <section className="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-gray-950 dark:text-gray-50">模型用量与费用控制</h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  当前为本地估算统计，用于预算提醒和发送前拦截，不等同于 DeepSeek 官方账单。
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200">
                <input
                  checked={isCostControlEnabled}
                  className="accent-green-500"
                  type="checkbox"
                  onChange={(event) => setCostControlEnabled(event.target.checked)}
                />
                开启费用控制
              </label>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-4">
              <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-950">
                <p className="text-xs text-gray-500 dark:text-gray-400">本月请求</p>
                <p className="mt-1 text-lg font-semibold text-gray-950 dark:text-gray-50">
                  {usageSummary.requestCount}
                </p>
              </div>
              <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-950">
                <p className="text-xs text-gray-500 dark:text-gray-400">输入 tokens</p>
                <p className="mt-1 text-lg font-semibold text-gray-950 dark:text-gray-50">
                  {usageSummary.inputTokens.toLocaleString()}
                </p>
              </div>
              <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-950">
                <p className="text-xs text-gray-500 dark:text-gray-400">输出 tokens</p>
                <p className="mt-1 text-lg font-semibold text-gray-950 dark:text-gray-50">
                  {usageSummary.outputTokens.toLocaleString()}
                </p>
              </div>
              <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-950">
                <p className="text-xs text-gray-500 dark:text-gray-400">估算费用</p>
                <p className="mt-1 text-lg font-semibold text-gray-950 dark:text-gray-50">
                  ${formatCost(usageSummary.estimatedCostUsd)}
                </p>
              </div>
            </div>

            {monthlyBudgetUsd && (
              <div className="mt-4">
                <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>本月预算使用率</span>
                  <span>{budgetUsagePercent}% / ${formatCost(monthlyBudgetUsd)}</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                  <div
                    className={`h-full rounded-full ${budgetUsagePercent >= 90 ? 'bg-red-500' : 'bg-green-500'}`}
                    style={{ width: `${budgetUsagePercent}%` }}
                  />
                </div>
              </div>
            )}

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-200">月度预算（美元）</span>
                <input
                  className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-950 outline-none focus:border-green-500 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-50"
                  min={0}
                  step={0.01}
                  type="number"
                  value={monthlyBudgetUsd ?? ''}
                  onChange={(event) =>
                    setMonthlyBudgetUsd(event.target.value ? Number(event.target.value) : undefined)
                  }
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-200">单次请求 token 限制</span>
                <input
                  className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-950 outline-none focus:border-green-500 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-50"
                  min={1}
                  type="number"
                  value={singleRequestTokenLimit ?? ''}
                  onChange={(event) =>
                    setSingleRequestTokenLimit(event.target.value ? Number(event.target.value) : undefined)
                  }
                />
              </label>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                type="button"
                onClick={() => {
                  if (window.confirm('确定清空模型用量统计吗？')) {
                    clearUsageRecords();
                  }
                }}
              >
                清空统计
              </button>
              {usageRecords[0] && (
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  最近一次：{usageRecords[0].model}，{usageRecords[0].totalTokens.toLocaleString()} tokens，$
                  {formatCost(usageRecords[0].estimatedCostUsd)}
                </p>
              )}
            </div>
          </section>
          <label className="block">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-200">系统提示词</span>
            <textarea
              className="mt-2 min-h-28 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-950 outline-none focus:border-green-500 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-50"
              value={systemPrompt}
              onChange={(event) => setSystemPrompt(event.target.value)}
            />
          </label>
          <section className="border-t border-gray-200 pt-5 dark:border-gray-800">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-gray-950 dark:text-gray-50">Prompt 模板</h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  自定义模板会显示在新会话空状态中，点击后自动填入输入框。
                </p>
              </div>
            </div>
            <form
              className="mt-4 space-y-3 rounded-xl border border-gray-200 p-4 dark:border-gray-800"
              onSubmit={(event) => {
                event.preventDefault();
                if (editingTemplate?.isBuiltIn) {
                  return;
                }

                const input = {
                  title: templateTitle,
                  description: templateDescription,
                  content: templateContent,
                };

                if (editingTemplateId) {
                  updateTemplate(editingTemplateId, input);
                } else {
                  addTemplate(input);
                }

                resetTemplateForm();
              }}
            >
              <input
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-950 outline-none focus:border-green-500 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-50"
                placeholder="模板标题，例如：生成周报"
                value={templateTitle}
                onChange={(event) => setTemplateTitle(event.target.value)}
              />
              <input
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-950 outline-none focus:border-green-500 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-50"
                placeholder="模板描述，可选"
                value={templateDescription}
                onChange={(event) => setTemplateDescription(event.target.value)}
              />
              <textarea
                className="min-h-28 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-950 outline-none focus:border-green-500 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-50"
                placeholder="模板内容，例如：请根据以下内容生成一份结构清晰的周报："
                value={templateContent}
                onChange={(event) => setTemplateContent(event.target.value)}
              />
              <div className="flex gap-2">
                <button
                  className="rounded-lg bg-green-500 px-4 py-2 text-sm font-medium text-white hover:bg-green-600 disabled:bg-gray-300"
                  disabled={!templateTitle.trim() || !templateContent.trim()}
                  type="submit"
                >
                  {editingTemplateId ? '保存模板' : '新增模板'}
                </button>
                {editingTemplateId && (
                  <button
                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                    type="button"
                    onClick={resetTemplateForm}
                  >
                    取消编辑
                  </button>
                )}
              </div>
            </form>
            <div className="mt-4 space-y-2">
              {templates.map((template) => (
                <div
                  className="flex items-start justify-between gap-3 rounded-xl border border-gray-200 p-3 dark:border-gray-800"
                  key={template.id}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="truncate text-sm font-medium text-gray-950 dark:text-gray-50">
                        {template.title}
                      </h3>
                      {template.isBuiltIn && (
                        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500 dark:bg-gray-800 dark:text-gray-300">
                          内置
                        </span>
                      )}
                    </div>
                    {template.description && (
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{template.description}</p>
                    )}
                    <p className="mt-2 line-clamp-2 text-xs text-gray-500 dark:text-gray-400">
                      {template.content}
                    </p>
                  </div>
                  {!template.isBuiltIn && (
                    <div className="flex shrink-0 gap-1">
                      <button
                        className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
                        type="button"
                        onClick={() => {
                          setEditingTemplateId(template.id);
                          setTemplateTitle(template.title);
                          setTemplateDescription(template.description ?? '');
                          setTemplateContent(template.content);
                        }}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600 dark:text-gray-300 dark:hover:bg-red-500/15 dark:hover:text-red-300"
                        type="button"
                        onClick={() => {
                          if (window.confirm('确定删除这个 Prompt 模板吗？')) {
                            deleteTemplate(template.id);
                          }
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}

function getCapabilityLabel(capability: ModelCapability) {
  const labels: Record<ModelCapability, string> = {
    chat: '对话',
    reasoning: '推理',
    fast: '高速',
    pro: '高质量',
    legacy: '旧版',
    custom: '自定义',
  };

  return labels[capability];
}
