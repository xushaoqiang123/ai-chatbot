import type { Conversation } from '../chat/chat.types';

export async function syncCloudConversations(token: string, conversations: Conversation[]) {
  const response = await fetch('/api/conversations/sync', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ conversations }),
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return (await response.json()) as { conversations: Conversation[] };
}

export async function saveCloudConversation(token: string, conversation: Conversation) {
  const response = await fetch(`/api/conversations/${conversation.id}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(conversation),
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }
}

export async function deleteCloudConversation(token: string, conversationId: string) {
  const response = await fetch(`/api/conversations/${conversationId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }
}

async function readErrorMessage(response: Response) {
  try {
    const payload = (await response.json()) as { message?: string };
    return payload.message ?? '云端同步失败，请稍后重试。';
  } catch {
    return '云端同步失败，请稍后重试。';
  }
}
