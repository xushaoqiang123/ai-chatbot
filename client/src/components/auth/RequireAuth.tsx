import { useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import type { PropsWithChildren } from 'react';
import { useAuthStore } from '../../features/auth/auth.store';

export function RequireAuth({ children }: PropsWithChildren) {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const isCheckingSession = useAuthStore((state) => state.isCheckingSession);
  const checkSession = useAuthStore((state) => state.checkSession);

  useEffect(() => {
    void checkSession();
  }, [checkSession]);

  if (!token) {
    return <Navigate replace to="/login" />;
  }

  if (isCheckingSession && !user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-chat-bg text-gray-500 dark:bg-gray-950 dark:text-gray-300">
        正在恢复登录状态...
      </main>
    );
  }

  return children;
}
