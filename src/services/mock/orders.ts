import type { Campaign, Order, OrderService } from '../orders.types';
import type { Scenario } from '.';
import { today } from '../../pages/format';

export function createMockOrders(scenario: () => Scenario, delay: number, now: () => string = today): OrderService {
  let next = 100;
  let campaigns: Campaign[] = [
    { id: 'kimono', title: 'Kimono du club', description: 'Commande groupée (exemple).', image: '', price: 12000, cost: 9000, sizes: ['S', 'M', 'L', 'XL'], deadline: '2027-06-30', active: true },
    { id: 'tshirt', title: 'T-shirt du club', description: 'Commande passée (exemple).', image: '', price: 5000, cost: 3500, sizes: ['S', 'M', 'L'], deadline: '2026-11-30', active: true },
  ];
  let orders: Order[] = [{ id: 'o1', campaignId: 'kimono', firstName: 'Awa', lastName: 'Diop', phone: '77 000 00 01', size: 'M', quantity: 1, notes: '', unitPrice: 12000, unitCost: 9000, status: 'pending' }];
  const fail = (message: string): never => { throw { code: 'rule', message }; };
  const wait = () => new Promise<void>((r) => setTimeout(r, delay));
  async function read<T>(data: T, empty: T): Promise<T> {
    const s = scenario();
    if (s === 'loading') return new Promise<T>(() => {});
    await wait();
    if (s === 'error') throw { code: 'mock_error', message: 'Erreur simulée' };
    return structuredClone(s === 'empty' ? empty : data);
  }

  return {
    campaigns: () => read(campaigns, []),
    orders: () => read(orders, []),
    createCampaign: async (c) => { campaigns = [{ ...c, id: `c${next++}` }, ...campaigns]; },
    updateCampaign: async (id, data) => { campaigns = campaigns.map((c) => (c.id === id ? { ...data, id } : c)); },
    setActive: async (id, active) => { campaigns = campaigns.map((c) => (c.id === id ? { ...c, active } : c)); },
    removeCampaign: async (id) => {
      if (orders.some((o) => o.campaignId === id)) fail('Cette campagne a des commandes : désactivez-la.');
      campaigns = campaigns.filter((c) => c.id !== id);
    },
    setStatus: async (id, status) => { orders = orders.map((o) => (o.id === id ? { ...o, status } : o)); },
    removeOrder: async (id) => { orders = orders.filter((o) => o.id !== id); },
    publicCampaign: async (id) => {
      const found = campaigns.find((c) => c.id === id && c.active);
      if (!found) return read(null, null);
      const { cost: _cost, ...visible } = found;
      return read(visible, null);
    },
    // comme le futur serveur : le prix vient de la campagne, jamais du navigateur
    placeOrder: async (campaignId, form) => {
      await wait();
      const c = campaigns.find((x) => x.id === campaignId);
      if (!c || !c.active || c.deadline < now()) return fail('Cette campagne est fermée.');
      if (!c.sizes.includes(form.size)) return fail('Taille indisponible.');
      if (!Number.isInteger(form.quantity) || form.quantity < 1 || form.quantity > 10) return fail('Quantité entre 1 et 10.');
      orders = [{ ...form, id: `o${next++}`, campaignId, unitPrice: c.price, unitCost: c.cost, status: 'pending' }, ...orders];
    },
  };
}
