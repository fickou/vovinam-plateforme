import { describe, expect, it } from 'vitest';
import { createMockServices } from '.';

const make = () => createMockServices(() => 'normal', 0);
const payment = { memberId: '2', seasonId: 's2', type: 'monthly' as const, month: 12, amount: 1000, method: 'cash' as const, date: '2026-12-20', status: 'validated' as const, proof: '', notes: '' };

describe('paiements fictifs', () => {
  it('refuse un mois déjà payé', async () => {
    const { payments } = make();
    await payments.add([payment]);
    await expect(payments.add([payment])).rejects.toMatchObject({ code: 'duplicate' });
  });
  it('refuse de supprimer un membre qui a payé', async () => {
    await expect(make().members.remove('5')).rejects.toMatchObject({ code: 'rule' });
  });
});
