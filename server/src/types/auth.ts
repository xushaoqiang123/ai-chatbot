export interface UserRecord {
  id: string;
  username: string;
  passwordHash: string;
  passwordSalt: string;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  username: string;
  createdAt: string;
}

export interface AuthTokenPayload {
  userId: string;
  username: string;
  exp: number;
}
