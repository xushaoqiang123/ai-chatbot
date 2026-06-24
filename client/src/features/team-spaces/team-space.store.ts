import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createId } from '../../lib/id/createId';
import { useAuditStore } from '../audit/audit.store';
import type { TeamRole, TeamSpace } from './team-space.types';

export const personalWorkspaceId = 'personal';

export type TeamPermission =
  | 'manage_space'
  | 'manage_members'
  | 'create_conversation'
  | 'edit_conversation'
  | 'delete_conversation'
  | 'view_conversation';

const rolePermissions: Record<TeamRole, TeamPermission[]> = {
  owner: ['manage_space', 'manage_members', 'create_conversation', 'edit_conversation', 'delete_conversation', 'view_conversation'],
  admin: ['manage_space', 'manage_members', 'create_conversation', 'edit_conversation', 'delete_conversation', 'view_conversation'],
  member: ['create_conversation', 'edit_conversation', 'delete_conversation', 'view_conversation'],
  viewer: ['view_conversation'],
};

interface TeamSpaceState {
  spaces: TeamSpace[];
  currentSpaceId: string;
  createSpace: (input: { name: string; description?: string; ownerName: string }) => string | undefined;
  updateSpace: (spaceId: string, input: { name: string; description?: string }) => void;
  deleteSpace: (spaceId: string) => void;
  addMember: (spaceId: string, input: { username: string; role: TeamRole }) => void;
  updateMemberRole: (spaceId: string, memberId: string, role: TeamRole) => void;
  removeMember: (spaceId: string, memberId: string) => void;
  setCurrentSpaceId: (spaceId: string) => void;
  getCurrentSpace: () => TeamSpace | undefined;
  getUserRole: (spaceId: string, username?: string) => TeamRole;
  can: (spaceId: string, username: string | undefined, permission: TeamPermission) => boolean;
}

export const useTeamSpaceStore = create<TeamSpaceState>()(
  persist(
    (set, get) => ({
      spaces: [],
      currentSpaceId: personalWorkspaceId,
      createSpace: (input) => {
        const name = input.name.trim();
        if (!name) {
          return undefined;
        }

        const now = new Date().toISOString();
        const ownerName = input.ownerName || 'local-user';
        const space: TeamSpace = {
          id: createId(),
          name: name.slice(0, 30),
          description: input.description?.trim() || undefined,
          ownerName,
          role: 'owner',
          members: [
            {
              id: createId(),
              username: ownerName,
              role: 'owner',
              joinedAt: now,
            },
          ],
          createdAt: now,
          updatedAt: now,
        };

        set((state) => ({
          spaces: [space, ...state.spaces],
          currentSpaceId: space.id,
        }));
        useAuditStore.getState().record({
          action: 'workspace.create',
          actor: ownerName,
          workspaceId: space.id,
          workspaceName: space.name,
          resourceType: 'workspace',
          resourceId: space.id,
          resourceName: space.name,
          result: 'success',
        });
        return space.id;
      },
      updateSpace: (spaceId, input) => {
        const name = input.name.trim();
        if (!name) {
          return;
        }

        set((state) => ({
          spaces: state.spaces.map((space) =>
            space.id === spaceId
              ? {
                  ...normalizeSpace(space),
                  name: name.slice(0, 30),
                  description: input.description?.trim() || undefined,
                  updatedAt: new Date().toISOString(),
                }
              : normalizeSpace(space),
          ),
        }));
        useAuditStore.getState().record({
          action: 'workspace.update',
          workspaceId: spaceId,
          resourceType: 'workspace',
          resourceId: spaceId,
          resourceName: name,
          result: 'success',
        });
      },
      deleteSpace: (spaceId) => {
        const space = get().spaces.find((item) => item.id === spaceId);
        set((state) => ({
          spaces: state.spaces.filter((space) => space.id !== spaceId).map(normalizeSpace),
          currentSpaceId: state.currentSpaceId === spaceId ? personalWorkspaceId : state.currentSpaceId,
        }));
        useAuditStore.getState().record({
          action: 'workspace.delete',
          workspaceId: spaceId,
          workspaceName: space?.name,
          resourceType: 'workspace',
          resourceId: spaceId,
          resourceName: space?.name,
          result: 'success',
        });
      },
      addMember: (spaceId, input) => {
        const username = input.username.trim();
        if (!username) {
          return;
        }

        set((state) => ({
          spaces: state.spaces.map((space) => {
            if (space.id !== spaceId) {
              return normalizeSpace(space);
            }

            const normalizedSpace = normalizeSpace(space);
            const existingMember = normalizedSpace.members.find(
              (member) => member.username.toLowerCase() === username.toLowerCase(),
            );
            if (existingMember) {
              return {
                ...normalizedSpace,
                members: normalizedSpace.members.map((member) =>
                  member.id === existingMember.id ? { ...member, role: input.role } : member,
                ),
                updatedAt: new Date().toISOString(),
              };
            }

            return {
              ...normalizedSpace,
              members: [
                ...normalizedSpace.members,
                {
                  id: createId(),
                  username,
                  role: input.role,
                  joinedAt: new Date().toISOString(),
                },
              ],
              updatedAt: new Date().toISOString(),
            };
          }),
        }));
        useAuditStore.getState().record({
          action: 'member.add',
          workspaceId: spaceId,
          resourceType: 'member',
          resourceName: username,
          result: 'success',
          detail: `角色：${getRoleLabel(input.role)}`,
        });
      },
      updateMemberRole: (spaceId, memberId, role) => {
        const member = get()
          .spaces.find((space) => space.id === spaceId)
          ?.members.find((item) => item.id === memberId);
        set((state) => ({
          spaces: state.spaces.map((space) =>
            space.id === spaceId
              ? {
                  ...normalizeSpace(space),
                  members: normalizeSpace(space).members.map((member) =>
                    member.id === memberId ? { ...member, role } : member,
                  ),
                  updatedAt: new Date().toISOString(),
                }
              : normalizeSpace(space),
          ),
        }));
        useAuditStore.getState().record({
          action: 'member.role.update',
          workspaceId: spaceId,
          resourceType: 'member',
          resourceId: memberId,
          resourceName: member?.username,
          result: 'success',
          detail: `新角色：${getRoleLabel(role)}`,
        });
      },
      removeMember: (spaceId, memberId) => {
        const member = get()
          .spaces.find((space) => space.id === spaceId)
          ?.members.find((item) => item.id === memberId);
        set((state) => ({
          spaces: state.spaces.map((space) =>
            space.id === spaceId
              ? {
                  ...normalizeSpace(space),
                  members: normalizeSpace(space).members.filter(
                    (member) => member.id !== memberId || member.role === 'owner',
                  ),
                  updatedAt: new Date().toISOString(),
                }
              : normalizeSpace(space),
          ),
        }));
        useAuditStore.getState().record({
          action: 'member.remove',
          workspaceId: spaceId,
          resourceType: 'member',
          resourceId: memberId,
          resourceName: member?.username,
          result: member?.role === 'owner' ? 'denied' : 'success',
        });
      },
      setCurrentSpaceId: (spaceId) => {
        set({ currentSpaceId: spaceId });
        useAuditStore.getState().record({
          action: 'workspace.switch',
          workspaceId: spaceId,
          resourceType: 'workspace',
          resourceId: spaceId,
          resourceName: getWorkspaceName(spaceId, get().spaces),
          result: 'success',
        });
      },
      getCurrentSpace: () => get().spaces.map(normalizeSpace).find((space) => space.id === get().currentSpaceId),
      getUserRole: (spaceId, username) => getUserRole(get().spaces, spaceId, username),
      can: (spaceId, username, permission) => {
        if (spaceId === personalWorkspaceId) {
          return true;
        }

        const role = getUserRole(get().spaces, spaceId, username);
        return rolePermissions[role].includes(permission);
      },
    }),
    {
      name: 'ai-chatbot-team-spaces',
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.spaces = state.spaces.map(normalizeSpace);
        }
      },
    },
  ),
);

export function getWorkspaceName(spaceId: string, spaces: TeamSpace[]) {
  if (spaceId === personalWorkspaceId) {
    return '个人空间';
  }

  return spaces.find((space) => space.id === spaceId)?.name ?? '未知空间';
}

export function getRoleLabel(role: TeamRole) {
  const labels: Record<TeamRole, string> = {
    owner: '拥有者',
    admin: '管理员',
    member: '成员',
    viewer: '访客',
  };

  return labels[role];
}

function getUserRole(spaces: TeamSpace[], spaceId: string, username?: string): TeamRole {
  if (spaceId === personalWorkspaceId) {
    return 'owner';
  }

  const space = spaces.map(normalizeSpace).find((item) => item.id === spaceId);
  if (!space) {
    return 'viewer';
  }

  if (!username) {
    return space.role;
  }

  return space.members.find((member) => member.username.toLowerCase() === username.toLowerCase())?.role ?? 'viewer';
}

function normalizeSpace(space: TeamSpace): TeamSpace {
  if (space.members?.length > 0) {
    return space;
  }

  return {
    ...space,
    role: space.role ?? 'owner',
    members: [
      {
        id: createId(),
        username: space.ownerName || 'local-user',
        role: space.role ?? 'owner',
        joinedAt: space.createdAt,
      },
    ],
  };
}
