import { createBrowserRouter } from 'react-router-dom';
import { AuditLogPage } from '../pages/AuditLogPage';
import { RequireAuth } from '../components/auth/RequireAuth';
import { AuthPage } from '../pages/AuthPage';
import { ChatPage } from '../pages/ChatPage';
import { KnowledgeBasePage } from '../pages/KnowledgeBasePage';
import { PluginMarketPage } from '../pages/PluginMarketPage';
import { SettingsPage } from '../pages/SettingsPage';
import { TeamSpacePage } from '../pages/TeamSpacePage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <RequireAuth>
        <ChatPage />
      </RequireAuth>
    ),
  },
  {
    path: '/settings',
    element: (
      <RequireAuth>
        <SettingsPage />
      </RequireAuth>
    ),
  },
  {
    path: '/knowledge-bases',
    element: (
      <RequireAuth>
        <KnowledgeBasePage />
      </RequireAuth>
    ),
  },
  {
    path: '/plugins',
    element: (
      <RequireAuth>
        <PluginMarketPage />
      </RequireAuth>
    ),
  },
  {
    path: '/team-spaces',
    element: (
      <RequireAuth>
        <TeamSpacePage />
      </RequireAuth>
    ),
  },
  {
    path: '/audit-logs',
    element: (
      <RequireAuth>
        <AuditLogPage />
      </RequireAuth>
    ),
  },
  {
    path: '/login',
    element: <AuthPage />,
  },
]);
