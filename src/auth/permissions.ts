import type { Role } from '../types';

export type Area = 'club' | 'finance' | 'grades' | 'orders' | 'site' | 'roles';
export type Access = 'none' | 'read' | 'write';

const matrix: Record<Area, Record<Role, Access>> = {
  club:    { super_admin: 'write', admin: 'write', treasurer: 'read',  coach: 'read',  member: 'none' },
  finance: { super_admin: 'write', admin: 'write', treasurer: 'write', coach: 'read',  member: 'none' },
  grades:  { super_admin: 'write', admin: 'write', treasurer: 'none',  coach: 'write', member: 'none' },
  orders:  { super_admin: 'write', admin: 'write', treasurer: 'write', coach: 'read',  member: 'none' },
  site:    { super_admin: 'write', admin: 'write', treasurer: 'none',  coach: 'none',  member: 'none' },
  roles:   { super_admin: 'write', admin: 'write', treasurer: 'none',  coach: 'none',  member: 'none' },
};

export const access = (role: Role, area: Area): Access => matrix[area][role];
