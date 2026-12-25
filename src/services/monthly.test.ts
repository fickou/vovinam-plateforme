import { describe, expect, it } from 'vitest';
import { monthly } from './rules';

const season = { id: 's', name: '2026-2027', start: '2026-12-01', end: '2027-02-28', registrationFee: 0, monthlyFee: 0, annualTotal: 0, active: true };

describe('évolution mensuelle', () => {
  it('cumule le solde mois après mois', () => {
    const op = { seasonId: 's', label: 'x', category: '758' };
    const rows = monthly(season, [], [
      { ...op, id: '1', kind: 'income', amount: 500, date: '2026-12-05' },
      { ...op, id: '2', kind: 'expense', amount: 200, date: '2027-01-05' },
    ]);
    expect(rows.map((r) => r.cumulated)).toEqual([500, 300, 300]);
  });
});
