import { describe, expect, it } from 'vitest';
import { createMockServices, DEMO_PASSWORD } from '.';

const make = () => createMockServices(() => 'normal', 0).auth;

describe('connexion fictive', () => {
  it('connecte avec le rôle du compte puis déconnecte', async () => {
    const auth = make();
    expect((await auth.signIn('coach@demo.sn', DEMO_PASSWORD)).role).toBe('coach');
    await auth.signOut();
    expect(await auth.currentUser()).toBeNull();
  });
  it('refuse un mauvais mot de passe', async () => {
    await expect(make().signIn('admin@demo.sn', 'faux')).rejects.toMatchObject({ code: 'invalid_credentials' });
  });
});
