export type AuditAction =
  | 'auth.register'
  | 'auth.login'
  | 'auth.logout'
  | 'workspace.switch'
  | 'workspace.create'
  | 'workspace.update'
  | 'workspace.delete'
  | 'member.add'
  | 'member.role.update'
  | 'member.remove'
  | 'conversation.create'
  | 'conversation.rename'
  | 'conversation.delete'
  | 'conversation.clear'
  | 'conversation.send'
  | 'plugin.enable'
  | 'plugin.disable'
  | 'plugin.enable_all'
  | 'plugin.disable_all';

export type AuditResourceType = 'auth' | 'workspace' | 'member' | 'conversation' | 'plugin';
export type AuditResult = 'success' | 'denied' | 'failure';

export interface AuditLogEntry {
  id: string;
  action: AuditAction;
  actor: string;
  workspaceId: string;
  workspaceName: string;
  resourceType: AuditResourceType;
  resourceId?: string;
  resourceName?: string;
  result: AuditResult;
  detail?: string;
  createdAt: string;
}
