export const orderStatuses = { pending: 'En attente', paid: 'Payée', delivered: 'Livrée' } as const;
export type OrderStatus = keyof typeof orderStatuses;
export interface Campaign { id: string; title: string; description: string; image: string; price: number; cost: number; sizes: string[]; deadline: string; active: boolean }
/** Ce que voit le public : jamais le prix de revient. */
export type PublicCampaign = Omit<Campaign, 'cost'>;
export interface OrderForm { firstName: string; lastName: string; phone: string; size: string; quantity: number; notes: string }
export interface Order extends OrderForm { id: string; campaignId: string; unitPrice: number; unitCost: number; status: OrderStatus }

export interface OrderService {
  campaigns(): Promise<Campaign[]>;
  orders(): Promise<Order[]>;
  createCampaign(campaign: Omit<Campaign, 'id'>): Promise<void>;
  updateCampaign(id: string, campaign: Omit<Campaign, 'id'>): Promise<void>;
  setActive(id: string, active: boolean): Promise<void>;
  removeCampaign(id: string): Promise<void>;
  setStatus(orderId: string, status: OrderStatus): Promise<void>;
  removeOrder(orderId: string): Promise<void>;
  publicCampaign(id: string): Promise<PublicCampaign | null>;
  placeOrder(campaignId: string, form: OrderForm): Promise<void>;
}
