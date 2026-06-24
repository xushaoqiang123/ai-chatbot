import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Puzzle, ShieldCheck } from 'lucide-react';
import { builtInPlugins } from '../features/plugins/plugin.catalog';
import { usePluginStore } from '../features/plugins/plugin.store';
import type { PluginCategory } from '../features/plugins/plugin.types';

const categoryLabels: Record<PluginCategory, string> = {
  chat: '聊天增强',
  knowledge: '知识能力',
  productivity: '效率工具',
  artifact: '产物处理',
};

export function PluginMarketPage() {
  const enabledPluginIds = usePluginStore((state) => state.enabledPluginIds);
  const isPluginEnabled = usePluginStore((state) => state.isPluginEnabled);
  const setPluginEnabled = usePluginStore((state) => state.setPluginEnabled);
  const enableAllBuiltIns = usePluginStore((state) => state.enableAllBuiltIns);
  const disableAllBuiltIns = usePluginStore((state) => state.disableAllBuiltIns);

  return (
    <main className="h-screen overflow-y-auto bg-chat-bg px-4 py-6 text-gray-950 dark:bg-gray-950 dark:text-gray-50">
      <div className="mx-auto max-w-5xl">
        <Link
          className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-950 dark:text-gray-300 dark:hover:text-white"
          to="/"
        >
          <ArrowLeft size={18} />
          返回聊天
        </Link>

        <section className="mt-6 rounded-xl bg-white p-6 shadow-sm dark:bg-gray-900">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300">
                <Puzzle size={22} />
              </div>
              <h1 className="mt-4 text-2xl font-semibold">插件市场</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-600 dark:text-gray-300">
                管理聊天助手的扩展能力。当前版本提供内置插件开关，第三方插件安装和沙箱执行会在后续版本扩展。
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                className="rounded-lg bg-green-500 px-4 py-2 text-sm font-medium text-white hover:bg-green-600"
                type="button"
                onClick={enableAllBuiltIns}
              >
                全部启用
              </button>
              <button
                className="rounded-lg border border-gray-200 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-200 dark:hover:bg-gray-800"
                type="button"
                onClick={disableAllBuiltIns}
              >
                全部停用
              </button>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2 text-sm">
            <span className="rounded-full bg-gray-100 px-3 py-1 text-gray-600 dark:bg-gray-800 dark:text-gray-300">
              已启用 {enabledPluginIds.length} / {builtInPlugins.length}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
              <ShieldCheck size={14} />
              当前仅支持内置可信插件
            </span>
          </div>
        </section>

        <section className="mt-5 grid gap-4 md:grid-cols-2">
          {builtInPlugins.map((plugin) => {
            const enabled = isPluginEnabled(plugin.id);

            return (
              <article
                className="rounded-xl bg-white p-5 shadow-sm transition hover:shadow-md dark:bg-gray-900"
                key={plugin.id}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold">{plugin.name}</h2>
                      <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                        {categoryLabels[plugin.category]}
                      </span>
                      {enabled && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-xs text-green-700 dark:bg-green-500/15 dark:text-green-300">
                          <CheckCircle2 size={12} />
                          已启用
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-300">{plugin.description}</p>
                  </div>
                  <button
                    className={`shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium ${
                      enabled
                        ? 'border border-gray-200 text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-200 dark:hover:bg-gray-800'
                        : 'bg-green-500 text-white hover:bg-green-600'
                    }`}
                    type="button"
                    onClick={() => setPluginEnabled(plugin.id, !enabled)}
                  >
                    {enabled ? '停用' : '启用'}
                  </button>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {plugin.capabilities.map((capability) => (
                    <span
                      className="rounded-full bg-gray-50 px-2.5 py-1 text-xs text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                      key={capability}
                    >
                      {capability}
                    </span>
                  ))}
                </div>
                <p className="mt-4 text-xs text-gray-400">
                  v{plugin.version} · {plugin.author} · {plugin.builtIn ? '内置插件' : '第三方插件'}
                </p>
              </article>
            );
          })}
        </section>
      </div>
    </main>
  );
}
