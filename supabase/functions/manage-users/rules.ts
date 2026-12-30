export type Role = 'super_admin' | 'admin' | 'treasurer' | 'coach' | 'member';
export type Input =
  | { action: 'approve'; requestId: string }
  | { action: 'resend'; userId: string }
  | { action: 'invite'; email: string; firstName: string; lastName: string; role: Role };

const roles: Role[] = ['super_admin', 'admin', 'treasurer', 'coach', 'member'];

/** Seul le super admin attribue les rôles d'administration. */
export const canAssign = (actor: Role, role: Role) =>
  actor === 'super_admin' || (actor === 'admin' && role !== 'admin' && role !== 'super_admin');

const text = (value: unknown, max: number) =>
  typeof value === 'string' && value.trim().length > 0 && value.trim().length <= max ? value.trim() : null;

/** Valide le corps de la requête ; renvoie null s'il est incorrect. */
export function parseInput(body: unknown): Input | null {
  const b = (body ?? {}) as Record<string, unknown>;
  if (b.action === 'approve') {
    const requestId = text(b.requestId, 36);
    return requestId && /^[0-9a-f-]{36}$/i.test(requestId) ? { action: 'approve', requestId } : null;
  }
  if (b.action === 'resend') {
    const userId = text(b.userId, 36);
    return userId && /^[0-9a-f-]{36}$/i.test(userId) ? { action: 'resend', userId } : null;
  }
  if (b.action === 'invite') {
    const email = text(b.email, 254)?.toLowerCase();
    const firstName = text(b.firstName, 80);
    const lastName = text(b.lastName, 80);
    const role = roles.find((r) => r === b.role);
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !firstName || !lastName || !role) return null;
    return { action: 'invite', email, firstName, lastName, role };
  }
  return null;
}
