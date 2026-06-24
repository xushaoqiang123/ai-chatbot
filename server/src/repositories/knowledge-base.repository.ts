import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from '../config/env.js';
import type { KnowledgeBase, KnowledgeDocument } from '../types/knowledge-base.js';

const KNOWLEDGE_BASES_FILE = env.DATA_DIR
  ? resolve(env.DATA_DIR, 'knowledge-bases.json')
  : fileURLToPath(new URL('../../data/knowledge-bases.json', import.meta.url));
let writeQueue = Promise.resolve();

export async function getKnowledgeBases(userId: string) {
  const knowledgeBases = await getAllKnowledgeBases();
  return knowledgeBases
    .filter((knowledgeBase) => knowledgeBase.userId === userId)
    .sort((left, right) => new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime());
}

export async function createKnowledgeBase(userId: string, name: string, description?: string) {
  const now = new Date().toISOString();
  const knowledgeBase: KnowledgeBase = {
    id: crypto.randomUUID(),
    userId,
    name,
    description,
    documents: [],
    createdAt: now,
    updatedAt: now,
  };
  const knowledgeBases = await getAllKnowledgeBases();
  await saveAllKnowledgeBases([...knowledgeBases, knowledgeBase]);
  return knowledgeBase;
}

export async function deleteKnowledgeBase(userId: string, knowledgeBaseId: string) {
  const knowledgeBases = await getAllKnowledgeBases();
  await saveAllKnowledgeBases(
    knowledgeBases.filter(
      (knowledgeBase) => !(knowledgeBase.userId === userId && knowledgeBase.id === knowledgeBaseId),
    ),
  );
}

export async function addKnowledgeDocument(
  userId: string,
  knowledgeBaseId: string,
  document: Omit<KnowledgeDocument, 'id' | 'createdAt'>,
) {
  const knowledgeBases = await getAllKnowledgeBases();
  const knowledgeBase = knowledgeBases.find(
    (item) => item.userId === userId && item.id === knowledgeBaseId,
  );

  if (!knowledgeBase) {
    throw new Error('知识库不存在。');
  }

  const knowledgeDocument: KnowledgeDocument = {
    ...document,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  knowledgeBase.documents = [knowledgeDocument, ...knowledgeBase.documents];
  knowledgeBase.updatedAt = new Date().toISOString();
  await saveAllKnowledgeBases(knowledgeBases);
  return knowledgeBase;
}

export async function deleteKnowledgeDocument(userId: string, knowledgeBaseId: string, documentId: string) {
  const knowledgeBases = await getAllKnowledgeBases();
  const knowledgeBase = knowledgeBases.find(
    (item) => item.userId === userId && item.id === knowledgeBaseId,
  );

  if (!knowledgeBase) {
    throw new Error('知识库不存在。');
  }

  knowledgeBase.documents = knowledgeBase.documents.filter((document) => document.id !== documentId);
  knowledgeBase.updatedAt = new Date().toISOString();
  await saveAllKnowledgeBases(knowledgeBases);
  return knowledgeBase;
}

async function getAllKnowledgeBases() {
  await ensureKnowledgeBasesFile();
  const content = await readFile(KNOWLEDGE_BASES_FILE, 'utf8');
  return JSON.parse(content) as KnowledgeBase[];
}

async function saveAllKnowledgeBases(knowledgeBases: KnowledgeBase[]) {
  writeQueue = writeQueue.then(async () => {
    await ensureKnowledgeBasesFile();
    await writeFile(KNOWLEDGE_BASES_FILE, JSON.stringify(knowledgeBases, null, 2), 'utf8');
  });
  await writeQueue;
}

async function ensureKnowledgeBasesFile() {
  try {
    await readFile(KNOWLEDGE_BASES_FILE, 'utf8');
  } catch {
    await mkdir(dirname(KNOWLEDGE_BASES_FILE), { recursive: true });
    await writeFile(KNOWLEDGE_BASES_FILE, '[]', 'utf8');
  }
}
