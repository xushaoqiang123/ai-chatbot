import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from '../config/env.js';
import type { UserRecord } from '../types/auth.js';

const USERS_FILE = env.DATA_DIR
  ? resolve(env.DATA_DIR, 'users.json')
  : fileURLToPath(new URL('../../data/users.json', import.meta.url));
let writeQueue = Promise.resolve();

export async function getUsers() {
  await ensureUsersFile();
  const content = await readFile(USERS_FILE, 'utf8');
  return JSON.parse(content) as UserRecord[];
}

export async function saveUsers(users: UserRecord[]) {
  writeQueue = writeQueue.then(async () => {
    await ensureUsersFile();
    await writeFile(USERS_FILE, JSON.stringify(users, null, 2), 'utf8');
  });
  await writeQueue;
}

export async function findUserByUsername(username: string) {
  const users = await getUsers();
  return users.find((user) => user.username.toLowerCase() === username.toLowerCase());
}

export async function findUserById(userId: string) {
  const users = await getUsers();
  return users.find((user) => user.id === userId);
}

export async function createUser(user: UserRecord) {
  const users = await getUsers();
  users.push(user);
  await saveUsers(users);
  return user;
}

async function ensureUsersFile() {
  try {
    await readFile(USERS_FILE, 'utf8');
  } catch {
    await mkdir(dirname(USERS_FILE), { recursive: true });
    await writeFile(USERS_FILE, '[]', 'utf8');
  }
}
