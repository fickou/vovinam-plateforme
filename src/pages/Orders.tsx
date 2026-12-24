import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { access } from '../auth/permissions';
import { Alert, inputClass, Label, Modal } from '../components/Modal';
import { Badge, Button, Card, StateView } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { services } from '../services';
import { orderStatuses, type OrderStatus } from '../services/orders.types';
import type { Role } from '../types';
import { download, toCsv } from './csv';
import { date, money } from './format';
import { readImage } from './readImage';

const fetchAll = async () => {
  const [campaigns, orders] = await Promise.all([services.orders.campaigns(), services.orders.orders()]);
  return { campaigns, orders };
};

export function Orders({ role }: { role: Role }) {
  const { data, error, reload } = useLoad(fetchAll);
  const [tab, setTab] = useState<'campaigns' | 'orders'>('campaigns');
  const [filter, setFilter] = useState('');
  const [open, setOpen] = useState(false);
  const [sizes, setSizes] = useState('S, M, L, XL');
  const [failure, setFailure] = useState('');
  const [copied, setCopied] = useState('');
  const canWrite = access(role, 'orders') === 'write';

  if (error) return <StateView title={error} action={<Button onClick={reload}>Réessayer</Button>} />;
  if (!data) return <StateView title="Chargement…" />;
  const { campaigns, orders } = data;
  const title = (id: string) => campaigns.find((c) => c.id === id)?.title ?? '—';
  const shown = orders.filter((o) => !filter || o.campaignId === filter);
  const sales = orders.reduce((s, o) => s + o.unitPrice * o.quantity, 0);
  const profit = orders.reduce((s, o) => s + (o.unitPrice - o.unitCost) * o.quantity, 0);

  async function run(action: () => Promise<void>) {
    try {
      await action();
      setFailure('');
      reload();
    } catch (err) {
      setFailure((err as { message: string }).message);
    }
  }

  async function copy(id: string) {
    const link = `${window.location.origin}/commande/${id}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied('Lien copié.');
    } catch {
      setCopied(link);
    }
  }

  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const list = [...new Set(sizes.split(',').map((s) => s.trim()).filter(Boolean))];
    if (list.length === 0) return setFailure('Indiquez au moins une taille.');
    try {
      const file = f.get('image') as File;
      await services.orders.createCampaign({
        title: String(f.get('title')).trim(), description: String(f.get('description')), image: file.size > 0 ? await readImage(file) : '',
        price: Number(f.get('price')), cost: Number(f.get('cost')), sizes: list, deadline: String(f.get('deadline')), active: f.get('active') === 'on',
      });
      setOpen(false);
      setFailure('');
      reload();
    } catch (err) {
      setFailure((err as { message: string }).message);
    }
  }

  const exportCsv = () => download('commandes.csv', toCsv([
    ['Nom', 'Prénom', 'Téléphone', 'Campagne', 'Taille', 'Quantité', 'Total', 'Statut'],
    ...shown.map((o) => [o.lastName, o.firstName, o.phone, title(o.campaignId), o.size, o.quantity, o.unitPrice * o.quantity, orderStatuses[o.status]]),
  ]));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Commandes &amp; Campagnes</h1>
        {canWrite && <Button onClick={() => { setFailure(''); setOpen(true); }}>Nouvelle campagne</Button>}
      </div>
      {!canWrite && <p className="text-sm text-ink-soft">Consultation seule.</p>}
      <div className="grid gap-3 sm:grid-cols-4">
        <Card><p className="text-sm">Campagnes</p><p className="text-2xl font-bold">{campaigns.length}</p></Card>
        <Card><p className="text-sm">Commandes</p><p className="text-2xl font-bold">{orders.length}</p></Card>
        <Card><p className="text-sm">Chiffre d’affaires</p><p className="text-2xl font-bold">{money(sales)}</p></Card>
        <Card><p className="text-sm">Bénéfice du club</p><p className="text-2xl font-bold">{money(profit)}</p></Card>
      </div>
      <div className="flex gap-2">
        <Button variant={tab === 'campaigns' ? 'primary' : 'outline'} onClick={() => setTab('campaigns')}>Campagnes ({campaigns.length})</Button>
        <Button variant={tab === 'orders' ? 'primary' : 'outline'} onClick={() => setTab('orders')}>Commandes ({orders.length})</Button>
      </div>
      {!open && <Alert text={failure} />}
      {copied && <p role="status" className="break-all text-sm text-success">{copied}</p>}

      {tab === 'campaigns' ? (
        <>
          {campaigns.length === 0 && <StateView title="Aucune campagne." />}
          {campaigns.map((c) => (
            <Card key={c.id}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">{c.title} <Badge tone={c.active ? 'success' : 'info'}>{c.active ? 'Active' : 'Inactive'}</Badge></p>
                  <p className="text-sm text-ink-soft">Vente {money(c.price)} · Revient {money(c.cost)} · Marge {money(c.price - c.cost)} · Limite {date(c.deadline)} · {orders.filter((o) => o.campaignId === c.id).length} commande(s)</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="outline" onClick={() => copy(c.id)}>Copier le lien</Button>
                  <Link className="text-sm underline" to={`/commande/${c.id}`}>Ouvrir</Link>
                  {canWrite && <>
                    <Button variant="outline" onClick={() => run(() => services.orders.setActive(c.id, !c.active))}>{c.active ? 'Désactiver' : 'Activer'}</Button>
                    <Button variant="outline" onClick={() => { if (window.confirm(`Supprimer « ${c.title} » ?`)) run(() => services.orders.removeCampaign(c.id)); }}>Supprimer</Button>
                  </>}
                </div>
              </div>
            </Card>
          ))}
        </>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            <select className="rounded-md border border-line px-3 py-2 text-sm" aria-label="Campagne" value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="">Toutes les campagnes</option>
              {campaigns.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
            <Button variant="outline" disabled={shown.length === 0} onClick={exportCsv}>Exporter en CSV</Button>
          </div>
          {shown.length === 0 ? <StateView title="Aucune commande." /> : (
            <Card>
              <div className="overflow-x-auto">
                <table className="w-full whitespace-nowrap text-left text-sm">
                  <thead><tr className="text-ink-muted">{['Acheteur', 'Téléphone', 'Campagne', 'Taille', 'Qté', 'Total', 'Statut', ''].map((h) => <th key={h} className="p-2">{h}</th>)}</tr></thead>
                  <tbody>
                    {shown.map((o) => (
                      <tr key={o.id} className="border-t border-line">
                        <td className="p-2 font-semibold">{o.firstName} {o.lastName}</td><td className="p-2">{o.phone}</td><td className="p-2">{title(o.campaignId)}</td>
                        <td className="p-2">{o.size}</td><td className="p-2">{o.quantity}</td><td className="p-2">{money(o.unitPrice * o.quantity)}</td>
                        <td className="p-2">
                          {canWrite ? (
                            <select aria-label="Statut" className="rounded-sm border border-line p-1" value={o.status} onChange={(e) => run(() => services.orders.setStatus(o.id, e.target.value as OrderStatus))}>
                              {Object.entries(orderStatuses).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                            </select>
                          ) : orderStatuses[o.status]}
                        </td>
                        <td className="p-2">{canWrite && <button type="button" className="text-danger underline" onClick={() => { if (window.confirm('Supprimer cette commande ?')) run(() => services.orders.removeOrder(o.id)); }}>Supprimer</button>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </>
      )}

      {open && (
        <Modal title="Nouvelle campagne" onClose={() => { setOpen(false); setFailure(''); }}>
          <form onSubmit={create} className="space-y-3">
            <Label text="Image (facultatif)"><input className={inputClass} type="file" name="image" accept="image/png,image/jpeg" /></Label>
            <Label text="Titre *"><input className={inputClass} name="title" required /></Label>
            <Label text="Description"><textarea className={inputClass} name="description" /></Label>
            <Label text="Prix de vente (FCFA) *"><input className={inputClass} name="price" type="number" min={0} step={1} required /></Label>
            <Label text="Prix de revient (FCFA) *"><input className={inputClass} name="cost" type="number" min={0} step={1} required /></Label>
            <Label text="Tailles, séparées par des virgules *"><input className={inputClass} value={sizes} onChange={(e) => setSizes(e.target.value)} required /></Label>
            <Label text="Date limite *"><input className={inputClass} name="deadline" type="date" required /></Label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked /> Campagne active</label>
            <Alert text={failure} />
            <Button type="submit">Créer la campagne</Button>
          </form>
        </Modal>
      )}
    </div>
  );
}
