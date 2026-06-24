import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, Trash2, UsersRound } from 'lucide-react';
import { useAuthStore } from '../features/auth/auth.store';
import { useChatStore } from '../features/chat/chat.store';
import {
  getRoleLabel,
  personalWorkspaceId,
  useTeamSpaceStore,
} from '../features/team-spaces/team-space.store';
import type { TeamRole } from '../features/team-spaces/team-space.types';

const roleOptions: TeamRole[] = ['admin', 'member', 'viewer'];

export function TeamSpacePage() {
  const user = useAuthStore((state) => state.user);
  const spaces = useTeamSpaceStore((state) => state.spaces);
  const currentSpaceId = useTeamSpaceStore((state) => state.currentSpaceId);
  const createSpace = useTeamSpaceStore((state) => state.createSpace);
  const updateSpace = useTeamSpaceStore((state) => state.updateSpace);
  const deleteSpace = useTeamSpaceStore((state) => state.deleteSpace);
  const addMember = useTeamSpaceStore((state) => state.addMember);
  const updateMemberRole = useTeamSpaceStore((state) => state.updateMemberRole);
  const removeMember = useTeamSpaceStore((state) => state.removeMember);
  const can = useTeamSpaceStore((state) => state.can);
  const switchWorkspace = useChatStore((state) => state.switchWorkspace);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [memberNameBySpace, setMemberNameBySpace] = useState<Record<string, string>>({});
  const [memberRoleBySpace, setMemberRoleBySpace] = useState<Record<string, TeamRole>>({});
  const username = user?.username ?? 'local-user';

  const handleCreate = () => {
    const spaceId = createSpace({ name, description, ownerName: username });
    if (spaceId) {
      setName('');
      setDescription('');
      void switchWorkspace(spaceId);
    }
  };

  return (
    <main className="h-screen overflow-y-auto bg-chat-bg px-4 py-6 text-gray-950 dark:bg-gray-950 dark:text-gray-50">
      <div className="mx-auto max-w-5xl">
        <Link
          className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-950 dark:text-gray-300 dark:hover:text-white"
          to="/"
        >
          <ArrowLeft size={18} />
          返回聊天
        </Link>

        <section className="mt-6 rounded-xl bg-white p-6 shadow-sm dark:bg-gray-900">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-300">
              <ShieldCheck size={22} />
            </div>
            <div>
              <h1 className="text-2xl font-semibold">团队空间与权限管理</h1>
              <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-300">
                创建团队空间，并用拥有者、管理员、成员、访客角色控制会话操作权限。当前为本地首版权限管理。
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-3 md:grid-cols-[1fr_1fr_auto]">
            <input
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-green-500 dark:border-gray-800 dark:bg-gray-950"
              placeholder="团队名称"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <input
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-green-500 dark:border-gray-800 dark:bg-gray-950"
              placeholder="团队描述，可选"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
            <button
              className="rounded-lg bg-green-500 px-4 py-2 text-sm font-medium text-white hover:bg-green-600 disabled:cursor-not-allowed disabled:bg-gray-300"
              disabled={!name.trim()}
              type="button"
              onClick={handleCreate}
            >
              创建团队
            </button>
          </div>
        </section>

        <section className="mt-5 rounded-xl bg-white p-5 shadow-sm dark:bg-gray-900">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">个人空间</h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">默认空间，拥有全部本地操作权限。</p>
            </div>
            <button
              className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-200 dark:hover:bg-gray-800"
              type="button"
              onClick={() => void switchWorkspace(personalWorkspaceId)}
            >
              {currentSpaceId === personalWorkspaceId ? '当前空间' : '切换'}
            </button>
          </div>
        </section>

        <section className="mt-5 space-y-4">
          {spaces.map((space) => {
            const canManageSpace = can(space.id, username, 'manage_space');
            const canManageMembers = can(space.id, username, 'manage_members');
            const memberName = memberNameBySpace[space.id] ?? '';
            const memberRole = memberRoleBySpace[space.id] ?? 'member';

            return (
              <article className="rounded-xl bg-white p-5 shadow-sm dark:bg-gray-900" key={space.id}>
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <UsersRound size={18} />
                      <h2 className="truncate font-semibold">{space.name}</h2>
                      <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                        {space.members.length} 人
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      {space.description || '暂无描述'} · 拥有者：{space.ownerName}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-200 dark:hover:bg-gray-800"
                      type="button"
                      onClick={() => void switchWorkspace(space.id)}
                    >
                      {currentSpaceId === space.id ? '当前空间' : '切换'}
                    </button>
                    {canManageSpace && (
                      <button
                        className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600 dark:text-gray-300 dark:hover:bg-red-500/15 dark:hover:text-red-300"
                        title="删除团队空间"
                        type="button"
                        onClick={() => {
                          if (window.confirm(`确定删除团队空间「${space.name}」吗？空间里的本地会话不会被自动删除。`)) {
                            deleteSpace(space.id);
                            if (currentSpaceId === space.id) {
                              void switchWorkspace(personalWorkspaceId);
                            }
                          }
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </div>

                {canManageSpace && (
                  <div className="mt-4 grid gap-2 md:grid-cols-2">
                    <input
                      className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-green-500 dark:border-gray-800 dark:bg-gray-950"
                      defaultValue={space.name}
                      onBlur={(event) => updateSpace(space.id, { name: event.target.value, description: space.description })}
                    />
                    <input
                      className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-green-500 dark:border-gray-800 dark:bg-gray-950"
                      defaultValue={space.description}
                      placeholder="团队描述"
                      onBlur={(event) => updateSpace(space.id, { name: space.name, description: event.target.value })}
                    />
                  </div>
                )}

                <div className="mt-5">
                  <h3 className="text-sm font-semibold">成员权限</h3>
                  <div className="mt-3 space-y-2">
                    {space.members.map((member) => (
                      <div
                        className="flex flex-col gap-2 rounded-lg border border-gray-100 px-3 py-2 dark:border-gray-800 md:flex-row md:items-center md:justify-between"
                        key={member.id}
                      >
                        <div>
                          <p className="text-sm font-medium">{member.username}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">{getRoleLabel(member.role)}</p>
                        </div>
                        <div className="flex gap-2">
                          <select
                            className="rounded-lg border border-gray-200 bg-white px-2 py-1 text-sm disabled:opacity-60 dark:border-gray-800 dark:bg-gray-950"
                            disabled={!canManageMembers || member.role === 'owner'}
                            value={member.role}
                            onChange={(event) => updateMemberRole(space.id, member.id, event.target.value as TeamRole)}
                          >
                            <option value="owner">拥有者</option>
                            <option value="admin">管理员</option>
                            <option value="member">成员</option>
                            <option value="viewer">访客</option>
                          </select>
                          {canManageMembers && member.role !== 'owner' && (
                            <button
                              className="rounded-lg px-2 py-1 text-sm text-red-600 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-500/15"
                              type="button"
                              onClick={() => removeMember(space.id, member.id)}
                            >
                              移除
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {canManageMembers && (
                    <div className="mt-3 grid gap-2 md:grid-cols-[1fr_auto_auto]">
                      <input
                        className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-green-500 dark:border-gray-800 dark:bg-gray-950"
                        placeholder="成员用户名"
                        value={memberName}
                        onChange={(event) =>
                          setMemberNameBySpace((state) => ({ ...state, [space.id]: event.target.value }))
                        }
                      />
                      <select
                        className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-950"
                        value={memberRole}
                        onChange={(event) =>
                          setMemberRoleBySpace((state) => ({ ...state, [space.id]: event.target.value as TeamRole }))
                        }
                      >
                        {roleOptions.map((role) => (
                          <option key={role} value={role}>
                            {getRoleLabel(role)}
                          </option>
                        ))}
                      </select>
                      <button
                        className="rounded-lg bg-green-500 px-4 py-2 text-sm font-medium text-white hover:bg-green-600 disabled:cursor-not-allowed disabled:bg-gray-300"
                        disabled={!memberName.trim()}
                        type="button"
                        onClick={() => {
                          addMember(space.id, { username: memberName, role: memberRole });
                          setMemberNameBySpace((state) => ({ ...state, [space.id]: '' }));
                        }}
                      >
                        添加成员
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      </div>
    </main>
  );
}
