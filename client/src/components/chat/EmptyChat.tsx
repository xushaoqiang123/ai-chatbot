import { useChatStore } from '../../features/chat/chat.store';
import { usePromptStore } from '../../features/prompts/prompt.store';

export function EmptyChat() {
  const setDraft = useChatStore((state) => state.setDraft);
  const templates = usePromptStore((state) => state.templates);

  return (
    <div className="mx-auto flex h-full max-w-2xl flex-col items-center justify-center text-center">
      <h2 className="text-2xl font-semibold text-gray-950 dark:text-gray-50">你好，我是 AI 聊天助手</h2>
      <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">输入问题，开始一段 DeepSeek 对话。</p>
      <div className="mt-6 grid w-full gap-3 sm:grid-cols-2">
        {templates.map((template) => (
          <button
            className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-left text-sm text-gray-700 shadow-sm hover:border-green-300 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100"
            key={template.id}
            type="button"
            onClick={() => setDraft(template.content)}
          >
            <span className="block font-medium">{template.title}</span>
            {template.description && (
              <span className="mt-1 block text-xs text-gray-500 dark:text-gray-400">{template.description}</span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
