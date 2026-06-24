import { create } from 'zustand';
import type { ChatMessage, ChatStreamEvent, Conversation } from './chat.types';
import { createId } from '../../lib/id/createId';
import { streamChat } from './chat.service';
import { useSettingsStore } from '../settings/settings.store';
import { useDocumentStore } from '../documents/document.store';
import { useKnowledgeBaseStore } from '../knowledge-bases/knowledge-base.store';
import { useSearchStore } from '../search/search.store';
import { useAuthStore } from '../auth/auth.store';
import { useAgentStore } from '../agents/agent.store';
import { useAuditStore } from '../audit/audit.store';
import { estimateTokens, useUsageStore } from '../usage/usage.store';
import { personalWorkspaceId, useTeamSpaceStore, type TeamPermission } from '../team-spaces/team-space.store';
import {
  deleteCloudConversation,
  saveCloudConversation,
  syncCloudConversations,
} from '../conversations/conversation.cloud.service';
import {
  deleteConversationById,
  getNonEmptyConversations,
  saveConversation,
  saveConversations,
} from '../conversations/conversation.repository';

const CLOUD_SYNC_DEBOUNCE_MS = 1200;
let cloudSyncTimer: number | undefined;

interface ChatState {
  draft: string;
  isStreaming: boolean;
  isInitialized: boolean;
  storageError?: string;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  syncError?: string;
  conversations: Conversation[];
  currentConversationId: string;
  messages: ChatMessage[];
  abortController?: AbortController;
  initialize: () => Promise<void>;
  switchWorkspace: (workspaceId: string) => Promise<void>;
  createConversation: () => Promise<void>;
  selectConversation: (conversationId: string) => void;
  deleteConversation: (conversationId: string) => Promise<void>;
  renameConversation: (conversationId: string, title: string) => Promise<void>;
  clearCurrentConversation: () => Promise<void>;
  regenerateLastResponse: () => Promise<void>;
  setDraft: (draft: string) => void;
  sendMessage: () => Promise<void>;
  stopStreaming: () => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  draft: '',
  isStreaming: false,
  isInitialized: false,
  storageError: undefined,
  syncStatus: 'idle',
  syncError: undefined,
  conversations: [],
  currentConversationId: createId(),
  messages: [],
  initialize: async () => {
    if (get().isInitialized) {
      return;
    }

    const workspaceId = useTeamSpaceStore.getState().currentSpaceId;
    let conversations: Conversation[];
    try {
      conversations = await getNonEmptyConversations(workspaceId);
    } catch {
      conversations = [];
      set({ storageError: '历史会话加载失败，本次聊天可能无法保存。' });
    }

    conversations = await syncWithCloudIfPossible(conversations, set);

    const activeConversation = conversations[0] ?? createEmptyConversation(workspaceId);

    if (conversations.length === 0 && activeConversation.messages.length > 0) {
      await saveConversation(activeConversation);
    }

    set({
      isInitialized: true,
      conversations: conversations.length === 0 ? [activeConversation] : conversations,
      currentConversationId: activeConversation.id,
      messages: activeConversation.messages,
    });
  },
  switchWorkspace: async (workspaceId) => {
    if (get().isStreaming) {
      return;
    }

    useTeamSpaceStore.getState().setCurrentSpaceId(workspaceId);
    await removeEmptyActiveConversation(get);

    let conversations: Conversation[];
    try {
      conversations = await getNonEmptyConversations(workspaceId);
    } catch {
      conversations = [];
      set({ storageError: '团队空间会话加载失败，本次聊天可能无法保存。' });
    }

    const activeConversation = conversations[0] ?? createEmptyConversation(workspaceId);
    set({
      conversations: conversations.length === 0 ? [activeConversation] : conversations,
      currentConversationId: activeConversation.id,
      messages: activeConversation.messages,
      draft: '',
    });
  },
  createConversation: async () => {
    if (!canCurrentUser('create_conversation')) {
      recordConversationAudit('conversation.create', 'denied', undefined, '当前角色没有创建会话权限。');
      set({ storageError: '当前角色没有创建会话权限。' });
      return;
    }

    await removeEmptyActiveConversation(get);
    const conversation = createEmptyConversation(getCurrentWorkspaceId());
    set((state) => ({
      currentConversationId: conversation.id,
      conversations: [conversation, ...state.conversations],
      messages: [],
      draft: '',
    }));
    recordConversationAudit('conversation.create', 'success', conversation.id, conversation.title);
  },
  selectConversation: (conversationId) => {
    const conversation = get().conversations.find((item) => item.id === conversationId);
    if (!conversation || get().isStreaming) {
      return;
    }

    set({
      currentConversationId: conversation.id,
      messages: conversation.messages,
      draft: '',
    });
  },
  deleteConversation: async (conversationId) => {
    if (get().isStreaming) {
      return;
    }
    if (!canCurrentUser('delete_conversation')) {
      recordConversationAudit('conversation.delete', 'denied', conversationId, '当前角色没有删除会话权限。');
      set({ storageError: '当前角色没有删除会话权限。' });
      return;
    }

    try {
      await deleteConversationById(conversationId);
    } catch {
      set({ storageError: '删除会话失败，请稍后重试。' });
      return;
    }

    await deleteCloudConversationIfPossible(conversationId, set);

    const remainingConversations = get().conversations.filter((conversation) => conversation.id !== conversationId);
    const nextConversation = remainingConversations[0] ?? createEmptyConversation(getCurrentWorkspaceId());

    set({
      conversations: remainingConversations.length === 0 ? [nextConversation] : remainingConversations,
      currentConversationId: nextConversation.id,
      messages: nextConversation.messages,
      draft: '',
    });
    recordConversationAudit('conversation.delete', 'success', conversationId);
  },
  renameConversation: async (conversationId, title) => {
    if (!canCurrentUser('edit_conversation')) {
      recordConversationAudit('conversation.clear', 'denied', conversationId, '当前角色没有清空会话权限。');
      recordConversationAudit('conversation.rename', 'denied', conversationId, '当前角色没有重命名会话权限。');
      set({ storageError: '当前角色没有重命名会话权限。' });
      return;
    }

    const normalizedTitle = title.trim();
    if (!normalizedTitle) {
      return;
    }

    const conversation = get().conversations.find((item) => item.id === conversationId);
    if (!conversation) {
      return;
    }

    const updatedConversation: Conversation = {
      ...conversation,
      title: normalizedTitle.slice(0, 40),
      updatedAt: new Date().toISOString(),
    };

    try {
      await saveConversation(updatedConversation);
    } catch {
      set({ storageError: '会话重命名保存失败，请稍后重试。' });
      return;
    }

    set((state) => ({
      conversations: state.conversations.map((item) =>
        item.id === conversationId ? updatedConversation : item,
      ),
    }));
    recordConversationAudit('conversation.rename', 'success', conversationId, normalizedTitle);
  },
  clearCurrentConversation: async () => {
    if (get().isStreaming) {
      return;
    }
    if (!canCurrentUser('edit_conversation')) {
      set({ storageError: '当前角色没有清空会话权限。' });
      return;
    }

    const conversationId = get().currentConversationId;
    const now = new Date().toISOString();
    const emptyConversation: Conversation = {
      id: conversationId,
      workspaceId: getCurrentWorkspaceId(),
      title: '新会话',
      createdAt:
        get().conversations.find((conversation) => conversation.id === conversationId)?.createdAt ?? now,
      updatedAt: now,
      messages: [],
    };

    try {
      await saveConversation(emptyConversation);
    } catch {
      set({ storageError: '清空会话保存失败，请稍后重试。' });
      return;
    }

    set((state) => ({
      messages: [],
      draft: '',
      conversations: state.conversations.map((conversation) =>
        conversation.id === conversationId ? emptyConversation : conversation,
      ),
    }));
    recordConversationAudit('conversation.clear', 'success', conversationId);
  },
  regenerateLastResponse: async () => {
    const state = get();
    if (state.isStreaming) {
      return;
    }
    if (!canCurrentUser('edit_conversation')) {
      set({ storageError: '当前角色没有重新生成回复权限。' });
      return;
    }

    const lastUserIndex = findLastIndex(state.messages, (message) => message.role === 'user');
    if (lastUserIndex === -1) {
      return;
    }

    const baseMessages = state.messages.slice(0, lastUserIndex + 1);
    const usageCheck = checkUsageLimit(baseMessages);
    if (!usageCheck.allowed) {
      set({ storageError: usageCheck.reason });
      return;
    }

    const assistantMessage: ChatMessage = {
      id: createId(),
      conversationId: state.currentConversationId,
      role: 'assistant',
      content: '',
      createdAt: new Date().toISOString(),
      status: 'streaming',
    };
    const abortController = new AbortController();

    set({
      messages: [...baseMessages, assistantMessage],
      isStreaming: true,
      abortController,
    });
    await persistActiveConversation(get);

    await requestAssistantResponse(baseMessages, assistantMessage.id, abortController, set, get);
  },
  setDraft: (draft) => set({ draft }),
  stopStreaming: () => {
    const state = get();
    state.abortController?.abort();
    const streamingMessage = [...state.messages]
      .reverse()
      .find((message) => message.role === 'assistant' && message.status === 'streaming');
    if (streamingMessage) {
      set((currentState) => ({
        messages: currentState.messages.map((message) =>
          message.id === streamingMessage.id
            ? {
                ...message,
                status: 'done',
                content: message.content || '已停止生成。',
              }
            : message,
        ),
      }));
      void persistActiveConversation(get);
    }
    set({ isStreaming: false, abortController: undefined });
  },
  sendMessage: async () => {
    const content = get().draft.trim();
    if (!content || get().isStreaming) {
      return;
    }
    if (!canCurrentUser('create_conversation')) {
      recordConversationAudit('conversation.send', 'denied', get().currentConversationId, '当前角色没有发送消息权限。');
      set({ storageError: '当前角色没有发送消息权限。' });
      return;
    }

    const conversationId = get().currentConversationId;
    const userMessage: ChatMessage = {
      id: createId(),
      conversationId,
      role: 'user',
      content,
      createdAt: new Date().toISOString(),
      status: 'done',
    };
    const assistantMessage: ChatMessage = {
      id: createId(),
      conversationId,
      role: 'assistant',
      content: '',
      createdAt: new Date().toISOString(),
      status: 'streaming',
    };
    const abortController = new AbortController();
    const requestMessages = [...get().messages, userMessage].map((message) => ({
      role: message.role,
      content: message.content,
    }));
    const usageCheck = checkUsageLimit(requestMessages);
    if (!usageCheck.allowed) {
      set({ storageError: usageCheck.reason });
      return;
    }

    set((state) => ({
      draft: '',
      isStreaming: true,
      abortController,
      messages: [...state.messages, userMessage, assistantMessage],
    }));
    recordConversationAudit('conversation.send', 'success', conversationId, content.slice(0, 60));
    await persistActiveConversation(get);

    await requestAssistantResponse(requestMessages, assistantMessage.id, abortController, set, get);
  },
}));

async function requestAssistantResponse(
  requestMessages: Array<{ role: ChatMessage['role']; content: string }>,
  assistantMessageId: string,
  abortController: AbortController,
  set: (partial: Partial<ChatState> | ((state: ChatState) => Partial<ChatState>)) => void,
  get: () => ChatState,
) {
    const settings = useSettingsStore.getState();
    const activeDocument = useDocumentStore.getState().activeDocument;
    const knowledgeBaseState = useKnowledgeBaseStore.getState();
    const activeKnowledgeBase = knowledgeBaseState.knowledgeBases.find(
      (knowledgeBase) => knowledgeBase.id === knowledgeBaseState.activeKnowledgeBaseId,
    );
    const searchState = useSearchStore.getState();
    const agentState = useAgentStore.getState();
    const latestUserMessage = [...requestMessages].reverse().find((message) => message.role === 'user');
    const shouldGenerateHtmlArtifact = latestUserMessage ? isHtmlArtifactRequest(latestUserMessage.content) : false;
    const webSearch = searchState.isWebSearchEnabled && latestUserMessage
      ? await searchState.runSearch(latestUserMessage.content, abortController.signal)
      : undefined;
    const systemPrompt = buildAugmentedSystemPrompt(
      settings.systemPrompt,
      activeDocument,
      activeKnowledgeBase,
      webSearch,
    );
    const usageInputText = buildUsageInputText(requestMessages, systemPrompt);

  try {
    await streamChat(
      {
        conversationId: get().currentConversationId,
        messages: requestMessages,
        modelConfig: {
          provider: 'deepseek',
          apiKey: settings.apiKey,
          model: settings.model,
          temperature: settings.temperature,
          maxTokens: shouldGenerateHtmlArtifact ? Math.max(settings.maxTokens ?? 0, 8192) : settings.maxTokens,
          systemPrompt,
        },
        collaboration: {
          enabled: agentState.isCollaborationEnabled,
        },
      },
      abortController.signal,
      (event) => {
        void applyStreamEvent(event, assistantMessageId, usageInputText, settings.model, set, get);
      },
    );
  } catch (error) {
    if (abortController.signal.aborted) {
      return;
    }

    set((state) => ({
      messages: state.messages.map((message) =>
        message.id === assistantMessageId
          ? {
              ...message,
              status: 'error',
              errorMessage: error instanceof Error ? error.message : '请求失败，请稍后重试。',
            }
          : message,
      ),
    }));
    await persistActiveConversation(get);
  } finally {
    set({ isStreaming: false, abortController: undefined });
  }
}

function isHtmlArtifactRequest(content: string) {
  return /html|网页|页面|网站|3d|three\.js|canvas|粒子|交互|可视化/i.test(content);
}

function buildAugmentedSystemPrompt(
  baseSystemPrompt: string,
  activeDocument: ReturnType<typeof useDocumentStore.getState>['activeDocument'],
  activeKnowledgeBase: ReturnType<typeof useKnowledgeBaseStore.getState>['knowledgeBases'][number] | undefined,
  webSearch: ReturnType<typeof useSearchStore.getState>['latestSearch'],
) {
  const contextSections: string[] = [];

  if (activeDocument) {
    contextSections.push(
      `用户当前上传文档：\n文档名称：${activeDocument.fileName}\n文档内容：\n${activeDocument.content}`,
    );
  }

  if (activeKnowledgeBase && activeKnowledgeBase.documents.length > 0) {
    const knowledgeContent = activeKnowledgeBase.documents
      .slice(0, 8)
      .map((document, index) => `文档 ${index + 1}：${document.fileName}\n${document.content.slice(0, 12_000)}`)
      .join('\n\n---\n\n');
    contextSections.push(`当前启用知识库：${activeKnowledgeBase.name}\n${knowledgeContent}`);
  }

  if (webSearch) {
    if (webSearch.results.length > 0) {
      const searchContent = webSearch.results
        .map(
          (result, index) =>
            `搜索结果 ${index + 1}\n标题：${result.title}\n链接：${result.url}\n摘要：${result.snippet}`,
        )
        .join('\n\n---\n\n');
      contextSections.push(`联网搜索结果：${webSearch.query}\n${searchContent}`);
    } else {
      contextSections.push(`联网搜索已执行，但没有找到可用结果。搜索词：${webSearch.query}`);
    }
  }

  if (contextSections.length === 0) {
    return baseSystemPrompt;
  }

  return `${baseSystemPrompt}\n\n请优先基于以下上下文回答问题。如果上下文中没有相关信息，请明确说明。\n\n${contextSections.join('\n\n========\n\n')}`;
}

function checkUsageLimit(messages: Array<{ role: ChatMessage['role']; content: string }>) {
  return useUsageStore.getState().checkBeforeRequest(estimateTokens(buildUsageInputText(messages)));
}

function buildUsageInputText(
  messages: Array<{ role: ChatMessage['role']; content: string }>,
  systemPrompt?: string,
) {
  return [
    systemPrompt ? `system: ${systemPrompt}` : undefined,
    ...messages.map((message) => `${message.role}: ${message.content}`),
  ]
    .filter(Boolean)
    .join('\n\n');
}

async function applyStreamEvent(
  event: ChatStreamEvent,
  assistantMessageId: string,
  usageInputText: string,
  model: string,
  set: (partial: Partial<ChatState> | ((state: ChatState) => Partial<ChatState>)) => void,
  get: () => ChatState,
) {
  if (event.type === 'delta' && event.content) {
    set((state) => ({
      messages: state.messages.map((message) =>
        message.id === assistantMessageId ? { ...message, content: message.content + event.content } : message,
      ),
    }));
    await persistActiveConversation(get);
  }

  if (event.type === 'done') {
    await markAssistantDone(assistantMessageId, usageInputText, model, set, get, event.finishReason);
  }

  if (event.type === 'error') {
    set((state) => ({
      messages: state.messages.map((message) =>
        message.id === assistantMessageId
          ? { ...message, status: 'error', errorMessage: event.message ?? 'DeepSeek 请求失败。' }
          : message,
      ),
    }));
    await persistActiveConversation(get);
  }
}

async function markAssistantDone(
  assistantMessageId: string,
  usageInputText: string,
  model: string,
  set: (partial: Partial<ChatState> | ((state: ChatState) => Partial<ChatState>)) => void,
  get: () => ChatState,
  finishReason?: string,
) {
  set((state) => ({
    messages: state.messages.map((message) =>
      message.id === assistantMessageId
        ? {
            ...message,
            status: 'done',
            errorMessage: finishReason === 'length' ? '输出达到长度上限，代码可能不完整，请继续让 AI 补全。' : message.errorMessage,
          }
        : message,
    ),
  }));
  const assistantMessage = get().messages.find((message) => message.id === assistantMessageId);
  if (assistantMessage?.content) {
    useUsageStore.getState().recordUsage({
      conversationId: assistantMessage.conversationId,
      model,
      inputText: usageInputText,
      outputText: assistantMessage.content,
    });
  }
  await persistActiveConversation(get);
}

async function persistActiveConversation(get: () => ChatState) {
  const state = get();
  const now = new Date().toISOString();
  const existingConversation = state.conversations.find(
    (conversation) => conversation.id === state.currentConversationId,
  );
  const title = getConversationTitle(state.messages);
  const conversation: Conversation = {
    id: state.currentConversationId,
    workspaceId: existingConversation?.workspaceId ?? getCurrentWorkspaceId(),
    title,
    createdAt: existingConversation?.createdAt ?? now,
    updatedAt: now,
    messages: state.messages,
  };

  try {
    await saveConversation(conversation);
  } catch {
    useChatStore.setState({ storageError: '会话保存失败，请检查浏览器存储权限或剩余空间。' });
    return;
  }

  useChatStore.setState({ storageError: undefined });
  scheduleCloudConversationSave(conversation);
  useChatStore.setState((currentState) => ({
    conversations: [
      conversation,
      ...currentState.conversations.filter((item) => item.id !== conversation.id),
    ].sort((left, right) => new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime()),
  }));
}

async function syncWithCloudIfPossible(
  localConversations: Conversation[],
  set: (partial: Partial<ChatState> | ((state: ChatState) => Partial<ChatState>)) => void,
) {
  const token = useAuthStore.getState().token;
  if (!token) {
    return localConversations;
  }

  try {
    set({ syncStatus: 'syncing', syncError: undefined });
    const response = await syncCloudConversations(token, localConversations);
    await saveConversations(response.conversations);
    const workspaceId = getCurrentWorkspaceId();
    const visibleConversations = response.conversations.filter(
      (conversation) => getConversationWorkspaceId(conversation) === workspaceId,
    );
    set({ syncStatus: 'synced', syncError: undefined });
    return visibleConversations;
  } catch (error) {
    set({
      syncStatus: 'error',
      syncError: error instanceof Error ? error.message : '云端同步失败，本次使用本地历史记录。',
    });
    return localConversations;
  }
}

function clearPendingCloudSync() {
  if (!cloudSyncTimer) {
    return;
  }

  window.clearTimeout(cloudSyncTimer);
  cloudSyncTimer = undefined;
}

function scheduleCloudConversationSave(conversation: Conversation) {
  const token = useAuthStore.getState().token;
  if (!token || conversation.messages.length === 0) {
    return;
  }

  if (cloudSyncTimer) {
    window.clearTimeout(cloudSyncTimer);
  }

  useChatStore.setState({ syncStatus: 'syncing', syncError: undefined });
  cloudSyncTimer = window.setTimeout(() => {
    cloudSyncTimer = undefined;
    void saveCloudConversationIfPossible(conversation);
  }, CLOUD_SYNC_DEBOUNCE_MS);
}

async function saveCloudConversationIfPossible(conversation: Conversation) {
  const token = useAuthStore.getState().token;
  if (!token || conversation.messages.length === 0) {
    return;
  }

  try {
    await saveCloudConversation(token, conversation);
    useChatStore.setState({ syncStatus: 'synced', syncError: undefined });
  } catch (error) {
    useChatStore.setState({
      syncStatus: 'error',
      syncError: error instanceof Error ? error.message : '会话云端保存失败。',
    });
  }
}

async function deleteCloudConversationIfPossible(
  conversationId: string,
  set: (partial: Partial<ChatState> | ((state: ChatState) => Partial<ChatState>)) => void,
) {
  const token = useAuthStore.getState().token;
  if (!token) {
    return;
  }

  try {
    clearPendingCloudSync();
    set({ syncStatus: 'syncing', syncError: undefined });
    await deleteCloudConversation(token, conversationId);
    set({ syncStatus: 'synced', syncError: undefined });
  } catch (error) {
    set({
      syncStatus: 'error',
      syncError: error instanceof Error ? error.message : '云端删除会话失败。',
    });
  }
}

async function removeEmptyActiveConversation(get: () => ChatState) {
  const state = get();
  const activeConversation = state.conversations.find(
    (conversation) => conversation.id === state.currentConversationId,
  );

  if (!activeConversation || activeConversation.messages.length > 0) {
    return;
  }

  try {
    await deleteConversationById(activeConversation.id);
    useChatStore.setState((currentState) => ({
      conversations: currentState.conversations.filter((conversation) => conversation.id !== activeConversation.id),
    }));
  } catch {
    useChatStore.setState({ storageError: '空会话清理失败，不影响继续聊天。' });
  }
}

function createEmptyConversation(workspaceId = getCurrentWorkspaceId()): Conversation {
  const now = new Date().toISOString();
  return {
    id: createId(),
    workspaceId,
    title: '新会话',
    createdAt: now,
    updatedAt: now,
    messages: [],
  };
}

function getConversationTitle(messages: ChatMessage[]) {
  const firstUserMessage = messages.find((message) => message.role === 'user');
  if (!firstUserMessage) {
    return '新会话';
  }

  return firstUserMessage.content.slice(0, 20);
}

function getCurrentWorkspaceId() {
  return useTeamSpaceStore.getState().currentSpaceId || personalWorkspaceId;
}

function canCurrentUser(permission: TeamPermission) {
  const username = useAuthStore.getState().user?.username;
  return useTeamSpaceStore.getState().can(getCurrentWorkspaceId(), username, permission);
}

function recordConversationAudit(
  action:
    | 'conversation.create'
    | 'conversation.rename'
    | 'conversation.delete'
    | 'conversation.clear'
    | 'conversation.send',
  result: 'success' | 'denied' | 'failure',
  conversationId?: string,
  detail?: string,
) {
  const conversation = conversationId
    ? useChatStore.getState().conversations.find((item) => item.id === conversationId)
    : undefined;
  useAuditStore.getState().record({
    action,
    resourceType: 'conversation',
    resourceId: conversationId,
    resourceName: conversation?.title,
    result,
    detail,
  });
}

function getConversationWorkspaceId(conversation: Conversation) {
  return conversation.workspaceId ?? personalWorkspaceId;
}

function findLastIndex<T>(items: T[], predicate: (item: T) => boolean) {
  for (let index = items.length - 1; index >= 0; index -= 1) {
    if (predicate(items[index])) {
      return index;
    }
  }

  return -1;
}
