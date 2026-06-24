export type TeamRole = 'owner' | 'admin' | 'member' | 'viewer';

export interface TeamMember {
  id: string;
  username: string;
  role: TeamRole;
  joinedAt: string;
}

export interface TeamSpace {
  id: string;
  name: string;
  description?: string;
  ownerName: string;
  role: TeamRole;
  members: TeamMember[];
  createdAt: string;
  updatedAt: string;
}
