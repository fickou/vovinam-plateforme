import { describe, expect, it } from 'vitest';
import { createMockOrders } from './orders';

const make = () => createMockOrders(() => 'normal', 0, () => '2026-12-24');
const form = { firstName: 'A', lastName: 'B', phone: '77', size: 'M', quantity: 2, notes: '' };

describe('commandes', () => {
  it('cache le prix de revient au public', async () => {
    expect(await make().publicCampaign('kimono')).not.toHaveProperty('cost');
  });
  it('enregistre le prix de la campagne', async () => {
    const service = make();
    await service.placeOrder('kimono', form);
    expect((await service.orders())[0]).toMatchObject({ unitPrice: 12000, status: 'pending' });
  });
  it('refuse une campagne dont la date est dépassée', async () => {
    await expect(make().placeOrder('tshirt', form)).rejects.toMatchObject({ code: 'rule' });
  });
});
