export interface Request { firstName: string; lastName: string; email: string; phone: string | null }

const text = (value: unknown, max: number) =>
  typeof value === 'string' && value.trim().length > 0 && value.trim().length <= max ? value.trim() : null;

/** Valide une demande publique ; renvoie null si elle est incorrecte. */
export function parseRequest(body: unknown): Request | null {
  const b = (body ?? {}) as Record<string, unknown>;
  const firstName = text(b.firstName, 80);
  const lastName = text(b.lastName, 80);
  const email = text(b.email, 254)?.toLowerCase();
  if (!firstName || !lastName || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return { firstName, lastName, email, phone: text(b.phone, 20) };
}

/** Dans un motif ILIKE, « % » et « _ » sont des jokers : on les neutralise. */
export const exact = (value: string) => value.replace(/[\\%_]/g, '\\$&');
