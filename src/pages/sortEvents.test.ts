import { describe, expect, it } from 'vitest';
import { sortEvents } from './sortEvents';

describe('événements', () => {
  it('place les prochains avant les passés', () => {
    const e = (id: string, date: string) => ({ id, date, title: id, description: '', images: [] });
    const order = sortEvents([e('vieux', '2025-01-01'), e('loin', '2027-06-01'), e('proche', '2027-01-05'), e('recent', '2026-12-01')], '2026-12-31');
    expect(order.map((x) => x.id)).toEqual(['proche', 'loin', 'recent', 'vieux']);
  });
});
