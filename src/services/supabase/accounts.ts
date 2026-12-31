import type { Role } from '../../types';
import type { Account } from '../admin.types';

export interface ProfileRow { id: string; first_name: string; last_name: string; email: string | null; created_at: string; activated_at?: string | null }
export interface RoleRow { user_id: string; role: Role }

export const toAccounts = (profiles: ProfileRow[], roles: RoleRow[]): Account[] =>
  profiles.map((p) => ({
    id: p.id, firstName: p.first_name, lastName: p.last_name, email: p.email ?? '',
    role: roles.find((r) => r.user_id === p.id)?.role ?? 'member',
    createdAt: p.created_at.slice(0, 10), activated: Boolean(p.activated_at),
  }));
