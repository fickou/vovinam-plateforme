import { describe, expect, it } from 'vitest';
import { createMockServices, DEMO_PASSWORD } from '.';

async function as(email: string) {
  const services = createMockServices(() => 'normal', 0);
  await services.auth.signIn(email, DEMO_PASSWORD);
  return services;
}

describe('gestion des rôles', () => {
  it('empêche un admin de nommer un admin', async () => {
    const { users } = await as('admin@demo.sn');
    await expect(users.changeRole('coach', 'admin')).rejects.toMatchObject({ code: 'rule' });
  });
  it('empêche de modifier un super admin', async () => {
    const { users } = await as('admin@demo.sn');
    await expect(users.changeRole('super_admin', 'member')).rejects.toMatchObject({ code: 'rule' });
  });
  it('ajoute une demande puis l’approuve en pratiquant', async () => {
    const { auth, users } = await as('admin@demo.sn');
    await auth.requestAccess({ firstName: 'A', lastName: 'B', email: 'ab@exemple.sn' });
    const request = (await users.requests()).find((r) => r.email === 'ab@exemple.sn');
    await users.approve(request!.id);
    expect((await users.accounts()).find((a) => a.email === 'ab@exemple.sn')?.role).toBe('member');
  });
});
