import { describe, expect, it } from 'vitest';
import { fromMember, toMember } from './mappers';

describe('conversion des membres', () => {
  const member = { firstName: 'A', lastName: 'B', phone: '', email: '', birthDate: '', guardianPhone: '', grade: '', status: 'active' as const, joinedOn: '' };
  it('envoie NULL pour les champs vides', () => {
    expect(fromMember(member)).toMatchObject({ birth_date: null, joined_on: null, phone: null });
  });
  it('rend des chaînes vides à l’écran', () => {
    expect(toMember({ id: '1', member_number: null, ...fromMember(member) })).toMatchObject({ birthDate: '', memberNumber: '' });
  });
});
