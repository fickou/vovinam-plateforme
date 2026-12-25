import type { Role } from '../types';

export const roleLabels: Record<Role, string> = { super_admin: 'Super administrateur', admin: 'Administrateur', treasurer: 'Trésorier', coach: 'Entraîneur', member: 'Pratiquant' };

/** Rôles qu'un utilisateur peut attribuer : seul le super admin nomme un admin. */
export const assignableRoles = (actor: Role): Role[] =>
  actor === 'super_admin' ? ['super_admin', 'admin', 'treasurer', 'coach', 'member']
    : actor === 'admin' ? ['treasurer', 'coach', 'member'] : [];
