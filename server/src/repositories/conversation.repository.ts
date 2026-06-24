import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from '../config/env.js';
import type { Conversation, UserConversationRecord } from '../types/conversation.js';

const CONVERSATIONS_FILE = env.DATA_DIR
  ? resolve(env.DATA_DIR, 'conversations.json')
  : fileURLToPath(new URL('../../data/conversations.json', import.meta.url));
let writeQueue = Promise.resolve();

export async function getUserConversations(userId: string) {
  const records = await getConversationRecords();
  return records
    .filter((record) => record.userId === userId)
    .map((record) => record.conversation)
    .sort((left, right) => new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime());
}

export async function saveUserConversation(userId: string, conversation: Conversation) {
  const records = await getConversationRecords();
  const nextRecords = [
    ...records.filter(
      (record) => !(record.userId === userId && record.conversation.id === conversation.id),
    ),
    { userId, conversation },
  ];
  await saveConversationRecords(nextRecords);
  return conversation;
}

export async function deleteUserConversation(userId: string, conversationId: string) {
  const records = await getConversationRecords();
  await saveConversationRecords(
    records.filter((record) => !(record.userId === userId && record.conversation.id === conversationId)),
  );
}

export async function syncUserConversations(userId: string, clientConversations: Conversation[]) {
  const records = await getConversationRecords();
  const otherRecords = records.filter((record) => record.userId !== userId);
  const serverConversations = records
    .filter((record) => record.userId === userId)
    .map((record) => record.conversation);
  const mergedConversations = mergeConversations(serverConversations, clientConversations);

  await saveConversationRecords([
    ...otherRecords,
    ...mergedConversations.map((conversation) => ({ userId, conversation })),
  ]);

  return mergedConversations.sort(
    (left, right) => new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime(),
  );
}

async function getConversationRecords() {
  await ensureConversationsFile();
  const content = await readFile(CONVERSATIONS_FILE, 'utf8');
  return JSON.parse(content) as UserConversationRecord[];
}

async function saveConversationRecords(records: UserConversationRecord[]) {
  writeQueue = writeQueue.then(async () => {
    await ensureConversationsFile();
    const tempFile = `${CONVERSATIONS_FILE}.tmp`;
    await writeFile(tempFile, JSON.stringify(records, null, 2), 'utf8');
    await renameFile(tempFile, CONVERSATIONS_FILE);
  });
  await writeQueue;
}

async function ensureConversationsFile() {
  try {
    await readFile(CONVERSATIONS_FILE, 'utf8');
  } catch {
    await mkdir(dirname(CONVERSATIONS_FILE), { recursive: true });
    await writeFile(CONVERSATIONS_FILE, '[]', 'utf8');
  }
}

async function renameFile(from: string, to: string) {
  const { rename } = await import('node:fs/promises');
  await rename(from, to);
}

function mergeConversations(serverConversations: Conversation[], clientConversations: Conversation[]) {
  const conversationsById = new Map<string, Conversation>();

  for (const conversation of [...serverConversations, ...clientConversations]) {
    const existingConversation = conversationsById.get(conversation.id);
    if (
      !existingConversation ||
      new Date(conversation.updatedAt).getTime() >= new Date(existingConversation.updatedAt).getTime()
    ) {
      conversationsById.set(conversation.id, conversation);
    }
  }

  return [...conversationsById.values()].filter((conversation) => conversation.messages.length > 0);
}
