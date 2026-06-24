import { useEffect, useState } from 'react';
import { ArrowLeft, Database, FileText, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useKnowledgeBaseStore } from '../features/knowledge-bases/knowledge-base.store';

export function KnowledgeBasePage() {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const knowledgeBases = useKnowledgeBaseStore((state) => state.knowledgeBases);
  const activeKnowledgeBaseId = useKnowledgeBaseStore((state) => state.activeKnowledgeBaseId);
  const isLoading = useKnowledgeBaseStore((state) => state.isLoading);
  const isUploading = useKnowledgeBaseStore((state) => state.isUploading);
  const error = useKnowledgeBaseStore((state) => state.error);
  const load = useKnowledgeBaseStore((state) => state.load);
  const createKnowledgeBase = useKnowledgeBaseStore((state) => state.createKnowledgeBase);
  const deleteKnowledgeBase = useKnowledgeBaseStore((state) => state.deleteKnowledgeBase);
  const uploadDocument = useKnowledgeBaseStore((state) => state.uploadDocument);
  const deleteDocument = useKnowledgeBaseStore((state) => state.deleteDocument);
  const setActiveKnowledgeBaseId = useKnowledgeBaseStore((state) => state.setActiveKnowledgeBaseId);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <main className="min-h-screen bg-chat-bg px-4 py-6 dark:bg-gray-950">
      <section className="mx-auto max-w-5xl rounded-xl bg-white p-5 shadow-sm dark:bg-gray-900">
        <Link className="mb-5 inline-flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300" to="/">
          <ArrowLeft size={16} />
          返回聊天
        </Link>
        <div className="flex items-center gap-2">
          <Database className="text-green-600" size={22} />
          <h1 className="text-xl font-semibold text-gray-950 dark:text-gray-50">知识库管理</h1>
        </div>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          创建知识库并上传文档，聊天时可选择知识库作为回答依据。
        </p>

        <form
          className="mt-6 grid gap-3 rounded-xl border border-gray-200 p-4 dark:border-gray-800 md:grid-cols-[1fr_1fr_auto]"
          onSubmit={(event) => {
            event.preventDefault();
            void createKnowledgeBase(name, description);
            setName('');
            setDescription('');
          }}
        >
          <input
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-950 outline-none focus:border-green-500 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-50"
            placeholder="知识库名称"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <input
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-950 outline-none focus:border-green-500 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-50"
            placeholder="描述，可选"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
          <button
            className="rounded-lg bg-green-500 px-4 py-2 font-medium text-white hover:bg-green-600 disabled:bg-gray-300"
            disabled={!name.trim()}
            type="submit"
          >
            创建知识库
          </button>
        </form>

        {error && <p className="mt-4 text-sm text-red-600 dark:text-red-300">{error}</p>}
        {isLoading && <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">正在加载知识库...</p>}

        <div className="mt-6 space-y-4">
          {knowledgeBases.map((knowledgeBase) => (
            <article className="rounded-xl border border-gray-200 p-4 dark:border-gray-800" key={knowledgeBase.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-semibold text-gray-950 dark:text-gray-50">{knowledgeBase.name}</h2>
                    {knowledgeBase.id === activeKnowledgeBaseId && (
                      <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs text-green-700 dark:bg-green-500/15 dark:text-green-300">
                        当前使用
                      </span>
                    )}
                  </div>
                  {knowledgeBase.description && (
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{knowledgeBase.description}</p>
                  )}
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {knowledgeBase.documents.length} 个文档
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                    type="button"
                    onClick={() =>
                      setActiveKnowledgeBaseId(
                        knowledgeBase.id === activeKnowledgeBaseId ? undefined : knowledgeBase.id,
                      )
                    }
                  >
                    {knowledgeBase.id === activeKnowledgeBaseId ? '取消使用' : '用于问答'}
                  </button>
                  <button
                    className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600 dark:text-gray-300 dark:hover:bg-red-500/15 dark:hover:text-red-300"
                    type="button"
                    onClick={() => {
                      if (window.confirm('确定删除这个知识库吗？')) {
                        void deleteKnowledgeBase(knowledgeBase.id);
                      }
                    }}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>

              <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-green-500 px-3 py-2 text-sm font-medium text-white hover:bg-green-600">
                <FileText size={16} />
                {isUploading ? '正在上传...' : '上传文档'}
                <input
                  accept=".txt,.md,.markdown,.pdf,.docx"
                  className="hidden"
                  disabled={isUploading}
                  type="file"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = '';
                    if (file) {
                      void uploadDocument(knowledgeBase.id, file);
                    }
                  }}
                />
              </label>

              <div className="mt-4 space-y-2">
                {knowledgeBase.documents.map((document) => (
                  <div
                    className="flex items-center justify-between gap-3 rounded-lg bg-gray-50 px-3 py-2 dark:bg-gray-800"
                    key={document.id}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm text-gray-950 dark:text-gray-50">{document.fileName}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{document.characterCount} 字</p>
                    </div>
                    <button
                      className="rounded-lg p-2 text-gray-500 hover:bg-white hover:text-red-600 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-red-300"
                      type="button"
                      onClick={() => {
                        if (window.confirm('确定删除这个文档吗？')) {
                          void deleteDocument(knowledgeBase.id, document.id);
                        }
                      }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
