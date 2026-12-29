import type { SupabaseClient } from '@supabase/supabase-js';
import type { Campaign, OrderService } from '../orders.types';
import { fetchAll } from './fetchAll';
import { fail } from './client';
import { upload } from './files';

interface CampaignRow {
  id: string; title: string; description: string | null; image_path: string | null; price: number; sizes: string[]; deadline: string; is_active: boolean;
}

export function createSupabaseOrders(db: SupabaseClient): OrderService {
  const toCampaign = (r: CampaignRow, cost: number): Campaign => ({
    id: r.id, title: r.title, description: r.description ?? '', price: r.price, cost, sizes: r.sizes, deadline: r.deadline, active: r.is_active,
    image: r.image_path ? db.storage.from('media').getPublicUrl(r.image_path).data.publicUrl : '',
  });
  const check = (result: { data: unknown[] | null; error: { code?: string } | null }, messages: Record<string, string> = {}) => {
    if (result.error) fail('rule', messages[result.error.code ?? ''] ?? 'Enregistrement impossible.');
    if (!result.data?.length) fail('forbidden', 'Action non autorisée.');
  };

  /** Campagne et prix de revient vivent dans deux tables : le coût reste invisible au public. */
  async function save(c: Omit<Campaign, 'id'>, id?: string) {
    const image = c.image.startsWith('data:') ? { image_path: await upload(db, 'media', c.image) } : {};
    const row: Record<string, unknown> = { title: c.title, description: c.description || null, price: c.price, sizes: c.sizes, deadline: c.deadline, is_active: c.active, ...image };
    const result = await (id ? db.from('order_campaigns').update(row).eq('id', id) : db.from('order_campaigns').insert(row)).select('id');
    check(result);
    check(await db.from('campaign_costs').upsert({ campaign_id: result.data![0].id, unit_cost: c.cost }).select('campaign_id'));
  }

  return {
    campaigns: async () => {
      const [campaigns, costs] = await Promise.all([
        db.from('order_campaigns').select('*').order('deadline', { ascending: false }),
        db.from('campaign_costs').select('*'),
      ]);
      if (campaigns.error || costs.error) return fail('load', 'Chargement des campagnes impossible.');
      return (campaigns.data as CampaignRow[]).map((r) => toCampaign(r, costs.data.find((x) => x.campaign_id === r.id)?.unit_cost ?? 0));
    },
    orders: async () => {
      const { data, error } = await fetchAll((from, to) => db.from('orders').select('*').order('created_at', { ascending: false }).order('id').range(from, to));
      if (error) return fail('load', 'Chargement des commandes impossible.');
      return data.map((o) => ({
        id: o.id, campaignId: o.campaign_id, firstName: o.first_name, lastName: o.last_name, phone: o.phone, size: o.size,
        quantity: o.quantity, notes: o.notes ?? '', unitPrice: o.unit_price, unitCost: o.unit_cost, status: o.status,
      }));
    },
    createCampaign: (c) => save(c),
    updateCampaign: (id, c) => save(c, id),
    setActive: async (id, active) => check(await db.from('order_campaigns').update({ is_active: active }).eq('id', id).select('id')),
    removeCampaign: async (id) => check(await db.from('order_campaigns').delete().eq('id', id).select('id'),
      { '23503': 'Cette campagne a des commandes : désactivez-la.' }),
    setStatus: async (id, status) => check(await db.from('orders').update({ status }).eq('id', id).select('id')),
    removeOrder: async (id) => check(await db.from('orders').delete().eq('id', id).select('id')),
    publicCampaign: async (id) => {
      // un lien mal recopié n'est pas un identifiant : « indisponible », pas une erreur
      if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
      const { data, error } = await db.from('order_campaigns').select('*').eq('id', id).eq('is_active', true).maybeSingle();
      if (error) return fail('load', 'Chargement impossible.');
      if (!data) return null;
      const { cost: _cost, ...visible } = toCampaign(data as CampaignRow, 0);
      return visible;
    },
    placeOrder: async (campaignId, f) => {
      // pas de .select() : le visiteur dépose sa commande sans pouvoir lire la table
      const { error } = await db.from('orders').insert({
        campaign_id: campaignId, first_name: f.firstName, last_name: f.lastName, phone: f.phone, size: f.size, quantity: f.quantity, notes: f.notes || null,
      });
      if (error) fail('rule', error.code === 'P0001' ? error.message : 'La commande n’a pas pu être enregistrée.');
    },
  };
}
