import { describe, expect, it } from 'vitest';
import type { Member } from '../types';
import { balance, lateMembers } from './rules';

const season = { id: 's', name: '2026-2027', start: '2026-12-01', end: '2027-07-31', registrationFee: 2000, monthlyFee: 1000, annualTotal: 10000, active: true };
const member = { id: 'm', status: 'active' } as Member;
const paid = { id: 'p', memberId: 'm', seasonId: 's', type: 'monthly' as const, month: 12, amount: 1000, method: 'cash' as const, date: '2026-12-10', status: 'validated' as const, proof: '', notes: '' };

describe('calculs', () => {
  it('réclame le mois courant à partir du 20', () => {
    expect(lateMembers([member], season, [paid], '2027-01-19')[0]).toMatchObject({ months: [], amount: 2000 });
    expect(lateMembers([member], season, [paid], '2027-01-20')[0]).toMatchObject({ months: [1], amount: 3000 });
  });
  it('ne réclame que décembre le 1er janvier', () => {
    expect(lateMembers([member], season, [], '2027-01-01')[0]).toMatchObject({ months: [12], amount: 3000 });
  });
  it('ne réclame rien avant la saison', () => expect(lateMembers([member], season, [], '2026-11-30')).toEqual([]));
  it('ignore les paiements en attente dans le bilan', () => {
    const result = balance('s', [paid, { ...paid, status: 'pending' }], [{ id: 'o', seasonId: 's', kind: 'expense', label: 'x', category: '604', amount: 400, date: '2026-12-11' }]);
    expect(result).toMatchObject({ income: 1000, expense: 400, net: 600 });
  });
});
