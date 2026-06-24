import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { loginRequest, meRequest, registerRequest } from './auth.service';
import type { AuthUser } from './auth.types';
import { useAuditStore } from '../audit/audit.store';

interface AuthState {
  token?: string;
  user?: AuthUser;
  isCheckingSession: boolean;
  authError?: string;
  register: (username: string, password: string) => Promise<void>;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  checkSession: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: undefined,
      user: undefined,
      isCheckingSession: false,
      authError: undefined,
      register: async (username, password) => {
        set({ authError: undefined });
        try {
          const response = await registerRequest(username, password);
          set({ token: response.token, user: response.user });
          useAuditStore.getState().record({
            action: 'auth.register',
            actor: response.user.username,
            resourceType: 'auth',
            resourceName: response.user.username,
            result: 'success',
          });
        } catch (error) {
          set({ authError: error instanceof Error ? error.message : '注册失败，请稍后重试。' });
        }
      },
      login: async (username, password) => {
        set({ authError: undefined });
        try {
          const response = await loginRequest(username, password);
          set({ token: response.token, user: response.user });
          useAuditStore.getState().record({
            action: 'auth.login',
            actor: response.user.username,
            resourceType: 'auth',
            resourceName: response.user.username,
            result: 'success',
          });
        } catch (error) {
          set({ authError: error instanceof Error ? error.message : '登录失败，请稍后重试。' });
        }
      },
      logout: () => {
        const actor = get().user?.username ?? 'anonymous';
        useAuditStore.getState().record({
          action: 'auth.logout',
          actor,
          resourceType: 'auth',
          resourceName: actor,
          result: 'success',
        });
        set({ token: undefined, user: undefined, authError: undefined });
      },
      checkSession: async () => {
        const token = get().token;
        if (!token || get().user) {
          return;
        }

        set({ isCheckingSession: true });
        try {
          const response = await meRequest(token);
          set({ user: response.user });
        } catch {
          set({ token: undefined, user: undefined });
        } finally {
          set({ isCheckingSession: false });
        }
      },
    }),
    {
      name: 'ai-chatbot-auth',
      partialize: (state) => ({
        token: state.token,
        user: state.user,
      }),
    },
  ),
);
