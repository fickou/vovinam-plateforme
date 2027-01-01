import { describe, expect, it } from 'vitest';
import type { Member } from '../types';
import { due, message, recipients } from './reminderMessages';

const child = (id: string, firstName: string, guardianPhone: string) => ({
  member: { id, firstName, lastName: 'Diop', phone: '', guardianPhone, guardianName: 'Madame Diop' } as Member,
  registration: false, months: [12], amount: 1000,
});

describe('relances', () => {
  it('réunit les enfants d’un même tuteur, quel que soit le format du numéro', () => {
    const [family, ...others] = recipients([child('1', 'Awa', '77 000 00 01'), child('2', 'Moussa', '+221 770000001')]);
    expect(others).toEqual([]);
    expect(family).toMatchObject({ total: 2000, guardian: true });
    const text = message(family, { hour: 10, wave: '' });
    expect(text).toContain('Bonjour Madame Diop');
    expect(text).toContain('• Awa');
    expect(text).toContain('• Moussa');
    expect(text).toContain('Total : 2 000 FCFA');
  });
  it('rédige une liste de mois lisible', () => {
    expect(due({ ...child('1', 'A', ''), registration: true, months: [12, 1] })).toBe('l’inscription et les mensualités de décembre et janvier');
  });
});
