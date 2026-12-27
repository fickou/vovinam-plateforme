import { describe, expect, it } from 'vitest';
import { convert, totals } from './reprise-conversion.mjs';

const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const empty = { seasons: [], members: [], profiles: [], payments: [], expenses: [], board_members: [], cotisation_lists: [],
  cotisation_entries: [], cotisation_expenses: [], reminders: [], order_campaigns: [], orders: [], public_gallery: [] };

describe('reprise', () => {
  it('transforme un montant négatif en recette', () => {
    const e = { id: id(1), season_id: id(2), description: 'Don', category: '758', expense_date: '2026-01-01' };
    const out = convert({ ...empty, expenses: [{ ...e, amount: -500 }, { ...e, id: id(3), amount: 200, category: 'x' }] });
    expect(out.operations.map((o) => [o.kind, o.category, o.amount])).toEqual([['income', '758', 500], ['expense', '628', 200]]);
    expect(totals([], out.operations)[id(2)]).toMatchObject({ recettes: 500, depenses: 200 });
  });
  it('met les statuts de paiement en minuscules', () => {
    const p = { id: id(1), member_id: id(2), season_id: id(3), amount: 1000, payment_type: 'monthly', month_number: 12, payment_method: 'wave', status: 'VALIDATED', payment_date: '2025-12-01' };
    expect(convert({ ...empty, payments: [p] }).payments[0]).toMatchObject({ status: 'validated', month: 12 });
  });
  it('calcule le prix de revient à partir de la marge', () => {
    const c = { id: id(1), name: 'K', price: 12000, margin: 3000, available_sizes: ['M'], deadline: '2026-01-01', is_active: false };
    expect(convert({ ...empty, order_campaigns: [c] }).costs[0].unit_cost).toBe(9000);
  });
  it('classe les anciennes catégories', () => {
    const e = { season_id: id(2), description: 'x', expense_date: '2026-01-01' };
    const out = convert({ ...empty, expenses: [
      { ...e, id: id(1), amount: 100, category: 'Transport' },
      { ...e, id: id(3), amount: -100, category: 'Recette Bureau sortant' },
    ] });
    expect(out.operations.map((o) => o.category)).toEqual(['624', '110']);
  });
});
