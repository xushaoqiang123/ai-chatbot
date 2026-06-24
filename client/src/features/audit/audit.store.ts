import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createId } from '../../lib/id/createId';
import { useAuthStore } from '../auth/auth.store';
import { getWorkspaceName, personalWorkspaceId, useTeamSpaceStore } from '../team-spaces/team-space.store';
import type { AuditLogEntry } from './audit.types';

const MAX_AUDIT_LOGS = 1000;

type AuditInput = Omit<AuditLogEntry, 'id' | 'actor' | 'workspaceId' | 'workspaceName' | 'createdAt'> & {
  actor?: string;
  workspaceId?: string;
  workspaceName?: string;
};

interface AuditState {
  logs: AuditLogEntry[];
  record: (input: AuditInput) => void;
  clear: () => void;
  exportJson: () => string;
  exportCsv: () => string;
}

export const useAuditStore = create<AuditState>()(
  persist(
    (set, get) => ({
      logs: [],
      record: (input) => {
        const spaces = useTeamSpaceStore.getState().spaces;
        const workspaceId = input.workspaceId ?? useTeamSpaceStore.getState().currentSpaceId ?? personalWorkspaceId;
        const entry: AuditLogEntry = {
          ...input,
          id: createId(),
          actor: input.actor ?? useAuthStore.getState().user?.username ?? 'anonymous',
          workspaceId,
          workspaceName: input.workspaceName ?? getWorkspaceName(workspaceId, spaces),
          createdAt: new Date().toISOString(),
        };

        set((state) => ({
          logs: [entry, ...state.logs].slice(0, MAX_AUDIT_LOGS),
        }));
      },
      clear: () => set({ logs: [] }),
      exportJson: () => JSON.stringify(get().logs, null, 2),
      exportCsv: () => toCsv(get().logs),
    }),
    {
      name: 'ai-chatbot-audit-logs',
    },
  ),
);

function toCsv(logs: AuditLogEntry[]) {
  const headers = [
    'createdAt',
    'actor',
    'workspaceName',
    'action',
    'resourceType',
    'resourceName',
    'result',
    'detail',
  ];
  const rows = logs.map((log) =>
    [
      log.createdAt,
      log.actor,
      log.workspaceName,
      log.action,
      log.resourceType,
      log.resourceName ?? '',
      log.result,
      log.detail ?? '',
    ]
      .map(escapeCsv)
      .join(','),
  );

  return [headers.join(','), ...rows].join('\n');
}

function escapeCsv(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}
