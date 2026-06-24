import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../features/auth/auth.store';

export function AuthPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const user = useAuthStore((state) => state.user);
  const authError = useAuthStore((state) => state.authError);
  const login = useAuthStore((state) => state.login);
  const register = useAuthStore((state) => state.register);

  if (user) {
    return <Navigate replace to="/" />;
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-chat-bg px-4 dark:bg-gray-950">
      <section className="w-full max-w-md rounded-xl bg-white p-6 shadow-sm dark:bg-gray-900">
        <h1 className="text-2xl font-semibold text-gray-950 dark:text-gray-50">
          {mode === 'login' ? '登录 AI 聊天助手' : '注册 AI 聊天助手'}
        </h1>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          登录后即可使用你的本地账号管理聊天助手。
        </p>
        <form
          className="mt-6 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (mode === 'login') {
              void login(username, password);
            } else {
              void register(username, password);
            }
          }}
        >
          <label className="block">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-200">用户名</span>
            <input
              className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-950 outline-none focus:border-green-500 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-50"
              placeholder="3-20 位字母、数字、_ 或 -"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-200">密码</span>
            <input
              className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-950 outline-none focus:border-green-500 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-50"
              placeholder="至少 6 位"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          {authError && <p className="text-sm text-red-600 dark:text-red-300">{authError}</p>}
          <button
            className="w-full rounded-lg bg-green-500 px-4 py-2 font-medium text-white hover:bg-green-600 disabled:bg-gray-300"
            disabled={!username.trim() || password.length < 6}
            type="submit"
          >
            {mode === 'login' ? '登录' : '注册'}
          </button>
        </form>
        <button
          className="mt-4 w-full text-sm text-gray-500 hover:text-green-600 dark:text-gray-400"
          type="button"
          onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
        >
          {mode === 'login' ? '还没有账号？去注册' : '已有账号？去登录'}
        </button>
      </section>
    </main>
  );
}
