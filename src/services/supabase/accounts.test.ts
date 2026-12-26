import { describe, expect, it } from 'vitest';
import { toAccounts } from './accounts';

describe('comptes', () => {
  it('associe le rôle et prend « member » par défaut', () => {
    const profile = { id: 'a', first_name: 'A', last_name: 'B', email: null, created_at: '2026-12-26T10:00:00Z' };
    const [admin, other] = toAccounts([profile, { ...profile, id: 'b' }], [{ user_id: 'a', role: 'admin' }]);
    expect(admin).toMatchObject({ role: 'admin', createdAt: '2026-12-26', email: '' });
    expect(other.role).toBe('member');
  });
});
