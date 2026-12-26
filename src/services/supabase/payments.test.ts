import { describe, expect, it } from 'vitest';
import { toPayment } from './mappers';

describe('conversion des paiements', () => {
  const row = { id: '1', member_id: 'm', season_id: 's', type: 'registration', month: null, amount: 2000, method: 'cash' as const, status: 'validated', paid_on: '2026-12-01', proof_path: null, notes: null };
  it('adapte une inscription', () => expect(toPayment(row)).toMatchObject({ month: undefined, proof: '', notes: '' }));
  it('traite un statut inconnu comme en attente', () => expect(toPayment({ ...row, status: 'other' }).status).toBe('pending'));
});
