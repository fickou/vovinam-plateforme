import { describe, expect, it } from 'vitest';
import { canAssign, parseInput } from './rules';

describe('fonction manage-users', () => {
  it('réserve les rôles d’administration au super admin', () => {
    expect(canAssign('admin', 'admin')).toBe(false);
    expect(canAssign('admin', 'coach')).toBe(true);
    expect(canAssign('super_admin', 'admin')).toBe(true);
    expect(canAssign('treasurer', 'member')).toBe(false);
  });
  it('rejette les saisies incorrectes', () => {
    expect(parseInput(null)).toBeNull();
    expect(parseInput({ action: 'approve', requestId: 'x' })).toBeNull();
    expect(parseInput({ action: 'invite', email: 'a@b.sn', firstName: 'A', lastName: 'B', role: 'root' })).toBeNull();
  });
  it('normalise l’adresse', () => {
    expect(parseInput({ action: 'invite', email: ' A@B.sn ', firstName: 'A', lastName: 'B', role: 'member' })).toMatchObject({ email: 'a@b.sn' });
  });
  it('exige un identifiant pour renvoyer un lien', () => {
    expect(parseInput({ action: 'resend', userId: 'x' })).toBeNull();
    expect(parseInput({ action: 'resend', userId: '00000000-0000-0000-0000-000000000001' })).toMatchObject({ action: 'resend' });
  });
});
