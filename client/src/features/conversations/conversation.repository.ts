import type { Conversation } from '../chat/chat.types';
import { personalWorkspaceId } from '../team-spaces/team-space.store';

const DB_NAME = 'ai-chatbot-db';
const DB_VERSION = 1;
const CONVERSATION_STORE = 'conversations';

let dbPromise: Promise<IDBDatabase> | undefined;

export async function getConversations(workspaceId?: string) {
  const db = await openDatabase();
  return new Promise<Conversation[]>((resolve, reject) => {
    const transaction = db.transaction(CONVERSATION_STORE, 'readonly');
    const request = transaction.objectStore(CONVERSATION_STORE).getAll();

    request.onsuccess = () => {
      const conversations = (request.result as Conversation[])
        .filter((conversation) => !workspaceId || getConversationWorkspaceId(conversation) === workspaceId)
        .sort((left, right) => new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime());
      resolve(conversations);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function getNonEmptyConversations(workspaceId?: string) {
  const conversations = await getConversations(workspaceId);
  const emptyConversations = conversations.filter((conversation) => conversation.messages.length === 0);
  const nonEmptyConversations = conversations.filter((conversation) => conversation.messages.length > 0);

  await Promise.all(emptyConversations.map((conversation) => deleteConversationById(conversation.id)));

  return nonEmptyConversations;
}

function getConversationWorkspaceId(conversation: Conversation) {
  return conversation.workspaceId ?? personalWorkspaceId;
}

export async function saveConversation(conversation: Conversation) {
  const db = await openDatabase();
  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(CONVERSATION_STORE, 'readwrite');
    const request = transaction.objectStore(CONVERSATION_STORE).put(conversation);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function saveConversations(conversations: Conversation[]) {
  await Promise.all(conversations.map((conversation) => saveConversation(conversation)));
}

export async function deleteConversationById(conversationId: string) {
  const db = await openDatabase();
  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(CONVERSATION_STORE, 'readwrite');
    const request = transaction.objectStore(CONVERSATION_STORE).delete(conversationId);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

function openDatabase() {
  if (!dbPromise) {
    dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(CONVERSATION_STORE)) {
          db.createObjectStore(CONVERSATION_STORE, { keyPath: 'id' });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  return dbPromise;
}
