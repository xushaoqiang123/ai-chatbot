import type { KnowledgeBase } from './knowledge-base.types';

export async function listKnowledgeBases(token: string) {
  const response = await fetch('/api/knowledge-bases', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return (await response.json()) as { knowledgeBases: KnowledgeBase[] };
}

export async function createKnowledgeBaseRequest(token: string, name: string, description?: string) {
  const response = await fetch('/api/knowledge-bases', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ name, description }),
  });
  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return (await response.json()) as { knowledgeBase: KnowledgeBase };
}

export async function deleteKnowledgeBaseRequest(token: string, knowledgeBaseId: string) {
  const response = await fetch(`/api/knowledge-bases/${knowledgeBaseId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }
}

export async function uploadKnowledgeDocumentRequest(token: string, knowledgeBaseId: string, file: File) {
  const formData = new FormData();
  formData.append('file', file);
  const response = await fetch(`/api/knowledge-bases/${knowledgeBaseId}/documents`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return (await response.json()) as { knowledgeBase: KnowledgeBase };
}

export async function deleteKnowledgeDocumentRequest(
  token: string,
  knowledgeBaseId: string,
  documentId: string,
) {
  const response = await fetch(`/api/knowledge-bases/${knowledgeBaseId}/documents/${documentId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return (await response.json()) as { knowledgeBase: KnowledgeBase };
}

async function readErrorMessage(response: Response) {
  try {
    const payload = (await response.json()) as { message?: string };
    return payload.message ?? '知识库请求失败，请稍后重试。';
  } catch {
    return '知识库请求失败，请稍后重试。';
  }
}
