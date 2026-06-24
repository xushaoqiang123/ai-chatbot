import type { AuthResponse, AuthUser } from './auth.types';

export async function registerRequest(username: string, password: string) {
  return requestAuth('/api/auth/register', username, password);
}

export async function loginRequest(username: string, password: string) {
  return requestAuth('/api/auth/login', username, password);
}

export async function meRequest(token: string) {
  const response = await fetch('/api/auth/me', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return (await response.json()) as { user: AuthUser };
}

async function requestAuth(url: string, username: string, password: string) {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ username, password }),
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return (await response.json()) as AuthResponse;
}

async function readErrorMessage(response: Response) {
  try {
    const payload = (await response.json()) as { message?: string };
    return payload.message ?? '账号请求失败，请稍后重试。';
  } catch {
    return '账号请求失败，请稍后重试。';
  }
}
