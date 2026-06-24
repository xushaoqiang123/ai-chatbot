import { useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Menu, RefreshCw, Settings, Trash2 } from 'lucide-react';
import { ChatInput } from './ChatInput';
import { EmptyChat } from './EmptyChat';
import { MessageList } from './MessageList';
import { useChatStore } from '../../features/chat/chat.store';

export function ChatWindow() {
  const messages = useChatStore((state) => state.messages);
  const conversations = useChatStore((state) => state.conversations);
  const currentConversationId = useChatStore((state) => state.currentConversationId);
  const isStreaming = useChatStore((state) => state.isStreaming);
  const clearCurrentConversation = useChatStore((state) => state.clearCurrentConversation);
  const regenerateLastResponse = useChatStore((state) => state.regenerateLastResponse);
  const storageError = useChatStore((state) => state.storageError);
  const currentConversation = conversations.find((conversation) => conversation.id === currentConversationId);
  const messagesContainerRef = useRef<HTMLElement>(null);
  const latestMessageSnapshot = useMemo(() => {
    const latestMessage = messages.at(-1);
    return latestMessage ? `${latestMessage.id}:${latestMessage.content.length}:${latestMessage.status ?? ''}` : '';
  }, [messages]);

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) {
      return;
    }

    requestAnimationFrame(() => {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: isStreaming ? 'auto' : 'smooth',
      });
    });
  }, [currentConversationId, isStreaming, latestMessageSnapshot, messages.length]);

  return (
    <main className="flex h-screen min-w-0 flex-col">
      <header className="flex h-14 items-center justify-between border-b border-gray-200 bg-white px-4 dark:border-gray-800 dark:bg-gray-900">
        <button
          className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800 md:hidden"
          type="button"
          onClick={() => window.dispatchEvent(new Event('open-mobile-sidebar'))}
        >
          <Menu size={20} />
        </button>
        <h2 className="min-w-0 truncate text-base font-semibold">{currentConversation?.title ?? '新会话'}</h2>
        <div className="flex items-center gap-1">
          <button
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-40 dark:text-gray-300 dark:hover:bg-gray-800"
            disabled={messages.length === 0 || isStreaming}
            title="重新生成"
            type="button"
            onClick={() => void regenerateLastResponse()}
          >
            <RefreshCw size={18} />
          </button>
          <button
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-40 dark:text-gray-300 dark:hover:bg-gray-800"
            disabled={messages.length === 0 || isStreaming}
            title="清空当前会话"
            type="button"
            onClick={() => {
              if (window.confirm('确定清空当前会话吗？')) {
                void clearCurrentConversation();
              }
            }}
          >
            <Trash2 size={18} />
          </button>
          <Link className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800" to="/settings">
            <Settings size={20} />
          </Link>
        </div>
      </header>
      {storageError && (
        <div className="border-b border-yellow-200 bg-yellow-50 px-4 py-2 text-sm text-yellow-800">
          {storageError}
        </div>
      )}
      <section ref={messagesContainerRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5">
        {messages.length === 0 ? <EmptyChat /> : <MessageList messages={messages} />}
      </section>
      <ChatInput />
    </main>
  );
}
