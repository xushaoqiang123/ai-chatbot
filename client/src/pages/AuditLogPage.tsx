import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Download, ShieldCheck, Trash2 } from 'lucide-react';
import { useAuditStore } from '../features/audit/audit.store';
import type { AuditResult } from '../features/audit/audit.types';

const resultLabels: Record<AuditResult, string> = {
  success: '成功',
  denied: '拒绝',
  failure: '失败',
};

export function AuditLogPage() {
  const logs = useAuditStore((state) => state.logs);
  const clear = useAuditStore((state) => state.clear);
  const exportJson = useAuditStore((state) => state.exportJson);
  const exportCsv = useAuditStore((state) => state.exportCsv);
  const [keyword, setKeyword] = useState('');
  const [result, setResult] = useState<AuditResult | 'all'>('all');

  const filteredLogs = useMemo(() => {
    const normalizedKeyword = keyword.trim().toLowerCase();
    return logs.filter((log) => {
      const matchedResult = result === 'all' || log.result === result;
      const matchedKeyword =
        !normalizedKeyword ||
        [log.actor, log.workspaceName, log.action, log.resourceName, log.detail]
          .filter(Boolean)
          .some((value) => value!.toLowerCase().includes(normalizedKeyword));

      return matchedResult && matchedKeyword;
    });
  }, [keyword, logs, result]);

  return (
    <main className="h-screen overflow-y-auto bg-chat-bg px-4 py-6 text-gray-950 dark:bg-gray-950 dark:text-gray-50">
      <div className="mx-auto max-w-6xl">
        <Link
          className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-950 dark:text-gray-300 dark:hover:text-white"
          to="/"
        >
          <ArrowLeft size={18} />
          返回聊天
        </Link>

        <section className="mt-6 rounded-xl bg-white p-6 shadow-sm dark:bg-gray-900">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                <ShieldCheck size={22} />
              </div>
              <h1 className="mt-4 text-2xl font-semibold">企业级审计日志</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-600 dark:text-gray-300">
                记录登录、团队空间、成员权限、会话操作和插件开关等关键事件。当前为本地审计首版，后续可升级为服务端不可篡改审计。
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-200 dark:hover:bg-gray-800"
                type="button"
                onClick={() => downloadText('audit-logs.json', exportJson(), 'application/json')}
              >
                <Download size={16} />
                导出 JSON
              </button>
              <button
                className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-200 dark:hover:bg-gray-800"
                type="button"
                onClick={() => downloadText('audit-logs.csv', exportCsv(), 'text/csv')}
              >
                <Download size={16} />
                导出 CSV
              </button>
              <button
                className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-500/15"
                type="button"
                onClick={() => {
                  if (window.confirm('确定清空本地审计日志吗？')) {
                    clear();
                  }
                }}
              >
                <Trash2 size={16} />
                清空
              </button>
            </div>
          </div>

          <div className="mt-6 grid gap-3 md:grid-cols-[1fr_180px]">
            <input
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-green-500 dark:border-gray-800 dark:bg-gray-950"
              placeholder="搜索操作者、空间、动作、资源或详情"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
            />
            <select
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-950"
              value={result}
              onChange={(event) => setResult(event.target.value as AuditResult | 'all')}
            >
              <option value="all">全部结果</option>
              <option value="success">成功</option>
              <option value="denied">拒绝</option>
              <option value="failure">失败</option>
            </select>
          </div>
        </section>

        <section className="mt-5 overflow-hidden rounded-xl bg-white shadow-sm dark:bg-gray-900">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-gray-200 text-xs uppercase text-gray-500 dark:border-gray-800 dark:text-gray-400">
                <tr>
                  <th className="px-4 py-3">时间</th>
                  <th className="px-4 py-3">操作者</th>
                  <th className="px-4 py-3">空间</th>
                  <th className="px-4 py-3">动作</th>
                  <th className="px-4 py-3">资源</th>
                  <th className="px-4 py-3">结果</th>
                  <th className="px-4 py-3">详情</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log) => (
                  <tr className="border-b border-gray-100 last:border-0 dark:border-gray-800" key={log.id}>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-500 dark:text-gray-400">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">{log.actor}</td>
                    <td className="px-4 py-3">{log.workspaceName}</td>
                    <td className="px-4 py-3 font-mono text-xs">{log.action}</td>
                    <td className="px-4 py-3">{log.resourceName || log.resourceType}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs ${
                          log.result === 'success'
                            ? 'bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-300'
                            : log.result === 'denied'
                              ? 'bg-yellow-50 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-300'
                              : 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300'
                        }`}
                      >
                        {resultLabels[log.result]}
                      </span>
                    </td>
                    <td className="max-w-md px-4 py-3 text-gray-600 dark:text-gray-300">{log.detail || '-'}</td>
                  </tr>
                ))}
                {filteredLogs.length === 0 && (
                  <tr>
                    <td className="px-4 py-8 text-center text-gray-500 dark:text-gray-400" colSpan={7}>
                      暂无审计日志
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}

function downloadText(fileName: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type: `${type};charset=utf-8` }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
