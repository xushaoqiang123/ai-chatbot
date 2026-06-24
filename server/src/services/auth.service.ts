import { createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { env } from '../config/env.js';
import { createUser, findUserById, findUserByUsername } from '../repositories/user.repository.js';
import type { AuthTokenPayload, PublicUser, UserRecord } from '../types/auth.js';

const scrypt = promisify(scryptCallback);
const TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;

export class AuthError extends Error {
  constructor(
    message: string,
    public readonly statusCode = 400,
  ) {
    super(message);
  }
}

export async function registerUser(username: string, password: string) {
  const normalizedUsername = normalizeUsername(username);
  assertPassword(password);

  const existingUser = await findUserByUsername(normalizedUsername);
  if (existingUser) {
    throw new AuthError('用户名已存在。', 409);
  }

  const passwordSalt = randomBytes(16).toString('hex');
  const passwordHash = await hashPassword(password, passwordSalt);
  const user: UserRecord = {
    id: crypto.randomUUID(),
    username: normalizedUsername,
    passwordHash,
    passwordSalt,
    createdAt: new Date().toISOString(),
  };

  await createUser(user);

  return createAuthResponse(user);
}

export async function loginUser(username: string, password: string) {
  const normalizedUsername = normalizeUsername(username);
  const user = await findUserByUsername(normalizedUsername);
  if (!user) {
    throw new AuthError('用户名或密码错误。', 401);
  }

  const isValidPassword = await verifyPassword(password, user.passwordSalt, user.passwordHash);
  if (!isValidPassword) {
    throw new AuthError('用户名或密码错误。', 401);
  }

  return createAuthResponse(user);
}

export async function getUserFromToken(token?: string) {
  if (!token) {
    throw new AuthError('请先登录。', 401);
  }

  const payload = verifyToken(token);
  const user = await findUserById(payload.userId);
  if (!user) {
    throw new AuthError('登录状态已失效，请重新登录。', 401);
  }

  return toPublicUser(user);
}

function createAuthResponse(user: UserRecord) {
  const publicUser = toPublicUser(user);
  return {
    user: publicUser,
    token: signToken({
      userId: user.id,
      username: user.username,
      exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS,
    }),
  };
}

function normalizeUsername(username: string) {
  const normalizedUsername = username.trim();
  if (!/^[a-zA-Z0-9_-]{3,20}$/.test(normalizedUsername)) {
    throw new AuthError('用户名需为 3-20 位字母、数字、下划线或短横线。');
  }

  return normalizedUsername;
}

function assertPassword(password: string) {
  if (password.length < 6 || password.length > 64) {
    throw new AuthError('密码长度需为 6-64 位。');
  }
}

async function hashPassword(password: string, salt: string) {
  const derivedKey = (await scrypt(password, salt, 64)) as Buffer;
  return derivedKey.toString('hex');
}

async function verifyPassword(password: string, salt: string, expectedHash: string) {
  const actualHash = await hashPassword(password, salt);
  const actualBuffer = Buffer.from(actualHash, 'hex');
  const expectedBuffer = Buffer.from(expectedHash, 'hex');
  return actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer);
}

function signToken(payload: AuthTokenPayload) {
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = createHmac('sha256', env.AUTH_SECRET).update(encodedPayload).digest('base64url');
  return `${encodedPayload}.${signature}`;
}

function verifyToken(token: string) {
  const [encodedPayload, signature] = token.split('.');
  if (!encodedPayload || !signature) {
    throw new AuthError('登录状态无效，请重新登录。', 401);
  }

  const expectedSignature = createHmac('sha256', env.AUTH_SECRET).update(encodedPayload).digest('base64url');
  if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature))) {
    throw new AuthError('登录状态无效，请重新登录。', 401);
  }

  const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as AuthTokenPayload;
  if (payload.exp < Math.floor(Date.now() / 1000)) {
    throw new AuthError('登录已过期，请重新登录。', 401);
  }

  return payload;
}

function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    username: user.username,
    createdAt: user.createdAt,
  };
}
