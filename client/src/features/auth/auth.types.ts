export interface AuthUser {
  id: string;
  username: string;
  createdAt: string;
}

export interface AuthResponse {
  user: AuthUser;
  token: string;
}
