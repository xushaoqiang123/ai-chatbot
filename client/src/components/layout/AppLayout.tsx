import type { PropsWithChildren } from 'react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Database, FileClock, LogOut, Puzzle, Settings, Trash2, User, UsersRound, X } from 'lucide-react';
import { useAuthStore } from '../../features/auth/auth.store';
import { useChatStore } from '../../features/chat/chat.store';
import { useKnowledgeBaseStore } from '../../features/knowledge-bases/knowledge-base.store';
import { personalWorkspaceId, useTeamSpaceStore } from '../../features/team-spaces/team-space.store';

export function AppLayout({ children }: PropsWithChildren) {
  const conversations = useChatStore((state) => state.conversations);
  const currentConversationId = useChatStore((state) => state.currentConversationId);
  const initialize = useChatStore((state) => state.initialize);
  const createConversation = useChatStore((state) => state.createConversation);
  const selectConversation = useChatStore((state) => state.selectConversation);
  const deleteConversation = useChatStore((state) => state.deleteConversation);
  const renameConversation = useChatStore((state) => state.renameConversation);
  const switchWorkspace = useChatStore((state) => state.switchWorkspace);
  const syncStatus = useChatStore((state) => state.syncStatus);
  const syncError = useChatStore((state) => state.syncError);
  const teamSpaces = useTeamSpaceStore((state) => state.spaces);
  const currentSpaceId = useTeamSpaceStore((state) => state.currentSpaceId);
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const loadKnowledgeBases = useKnowledgeBaseStore((state) => state.load);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  useEffect(() => {
    void initialize();
    void loadKnowledgeBases();
  }, [initialize, loadKnowledgeBases]);

  useEffect(() => {
    const openSidebar = () => setIsMobileSidebarOpen(true);
    window.addEventListener('open-mobile-sidebar', openSidebar);
    return () => window.removeEventListener('open-mobile-sidebar', openSidebar);
  }, []);

  const sidebar = (
    <div className="flex h-full flex-col p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">AI 聊天助手</h1>
        <div className="flex items-center gap-1">
          <Link className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800" to="/settings">
            <Settings size={18} />
          </Link>
          <button
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800 md:hidden"
            type="button"
            onClick={() => setIsMobileSidebarOpen(false)}
          >
            <X size={18} />
          </button>
        </div>
      </div>
      {user && (
        <div className="mt-4 flex items-center justify-between rounded-xl bg-gray-50 px-3 py-2 dark:bg-gray-800">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-green-500 text-white">
              <User size={16} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{user.username}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">已登录</p>
            </div>
          </div>
          <button
            className="rounded-lg p-2 text-gray-500 hover:bg-white hover:text-red-600 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-red-300"
            title="退出登录"
            type="button"
            onClick={logout}
          >
            <LogOut size={16} />
          </button>
        </div>
      )}
      {user && (
        <p
          className={`mt-2 text-xs ${
            syncStatus === 'error'
              ? 'text-red-600 dark:text-red-300'
              : 'text-gray-500 dark:text-gray-400'
          }`}
          title={syncError}
        >
          {syncStatus === 'syncing' && '历史记录同步中...'}
          {syncStatus === 'synced' && '历史记录已云端同步'}
          {syncStatus === 'error' && (syncError ?? '历史记录同步失败')}
          {syncStatus === 'idle' && '历史记录将在登录后同步'}
        </p>
      )}
      <div className="mt-4 rounded-xl border border-gray-200 p-3 dark:border-gray-800">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-sm font-medium">
            <UsersRound size={16} />
            团队空间
          </span>
          <Link
            className="text-xs text-green-600 hover:text-green-700 dark:text-green-300"
            to="/team-spaces"
            onClick={() => setIsMobileSidebarOpen(false)}
          >
            管理
          </Link>
        </div>
        <select
          className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-green-500 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
          value={currentSpaceId}
          onChange={(event) => {
            void switchWorkspace(event.target.value);
            setIsMobileSidebarOpen(false);
          }}
        >
          <option value={personalWorkspaceId}>个人空间</option>
          {teamSpaces.map((space) => (
            <option key={space.id} value={space.id}>
              {space.name}
            </option>
          ))}
        </select>
      </div>
      <button
        className="mt-5 w-full rounded-lg bg-green-500 px-4 py-2 text-sm font-medium text-white hover:bg-green-600"
        type="button"
        onClick={() => {
          void createConversation();
          setIsMobileSidebarOpen(false);
        }}
      >
        新建会话
      </button>
      <Link
        className="mt-3 inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-200 dark:hover:bg-gray-800"
        to="/knowledge-bases"
        onClick={() => setIsMobileSidebarOpen(false)}
      >
        <Database size={16} />
        知识库管理
      </Link>
      <Link
        className="mt-3 inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-200 dark:hover:bg-gray-800"
        to="/plugins"
        onClick={() => setIsMobileSidebarOpen(false)}
      >
        <Puzzle size={16} />
        插件市场
      </Link>
      <Link
        className="mt-3 inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-200 dark:hover:bg-gray-800"
        to="/audit-logs"
        onClick={() => setIsMobileSidebarOpen(false)}
      >
        <FileClock size={16} />
        审计日志
      </Link>
      <div className="mt-5 min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain pr-1">
        {conversations.map((conversation) => {
          const isActive = conversation.id === currentConversationId;

          return (
            <div
              className={`group flex items-center gap-2 rounded-lg px-3 py-2 ${
                isActive
                  ? 'bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-300'
                  : 'text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800'
              }`}
              key={conversation.id}
            >
              <button
                className="min-w-0 flex-1 truncate text-left text-sm"
                title="双击重命名"
                type="button"
                onClick={() => {
                  selectConversation(conversation.id);
                  setIsMobileSidebarOpen(false);
                }}
                onDoubleClick={() => {
                  const title = window.prompt('请输入新的会话名称', conversation.title);
                  if (title !== null) {
                    void renameConversation(conversation.id, title);
                  }
                }}
              >
                {conversation.title}
              </button>
              <button
                className="rounded p-1 text-gray-400 opacity-0 hover:bg-white hover:text-red-500 group-hover:opacity-100 dark:hover:bg-gray-700"
                title="删除会话"
                type="button"
                onClick={() => {
                  if (window.confirm('确定删除这个会话吗？')) {
                    void deleteConversation(conversation.id);
                  }
                }}
              >
                <Trash2 size={15} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-chat-bg text-gray-950 dark:bg-gray-950 dark:text-gray-50">
      <aside className="hidden h-full w-72 shrink-0 border-r border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900 md:block">
        {sidebar}
      </aside>
      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button
            className="absolute inset-0 bg-black/40"
            aria-label="关闭会话列表"
            type="button"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
          <aside className="relative h-full w-80 max-w-[86vw] bg-white shadow-xl dark:bg-gray-900">{sidebar}</aside>
        </div>
      )}
      <div className="min-h-0 min-w-0 flex-1 overflow-hidden">{children}</div>
    </div>
  );
}
