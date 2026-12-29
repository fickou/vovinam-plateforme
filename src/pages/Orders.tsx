import { Paginated } from '../components/Paginated';
import { MobileList } from '../components/MobileList';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { RowMenu } from '../components/RowMenu';
import { Pencil, Trash2 } from 'lucide-react';
import { Tabs } from '../components/Tabs';
import { access } from '../auth/permissions';
import { Alert, inputClass, Label, Modal, ModalFooter } from '../components/Modal';
import { Badge, Button, PageHeader, Stat, StateView } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { services } from '../services';
import { orderStatuses, type Campaign, type OrderStatus } from '../services/orders.types';
import type { Role } from '../types';
import { download, toCsv } from './csv';
import { date, money, today } from './format';
import { readImage } from './readImage';

const fetchAll = async () => {
  const [campaigns, orders] = await Promise.all([services.orders.campaigns(), services.orders.orders()]);
  return { campaigns, orders };
};

export function Orders({ role }: { role: Role }) {
  const { data, error, reload } = useLoad(fetchAll);
  const [tab, setTab] = useState<'campaigns' | 'orders'>('campaigns');
  const [filter, setFilter] = useState('');
  const [open, setOpen] = useState<Campaign | 'new' | null>(null);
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
      const current = open && open !== 'new' ? open : null;
      const data = {
        title: String(f.get('title')).trim(), description: String(f.get('description')), image: file.size > 0 ? await readImage(file) : current?.image ?? '',
        price: Number(f.get('price')), cost: Number(f.get('cost')), sizes: list, deadline: String(f.get('deadline')), active: f.get('active') === 'on',
      };
      if (current) await services.orders.updateCampaign(current.id, data);
      else await services.orders.createCampaign(data);
      setOpen(null);
      setFailure('');
      reload();
    } catch (err) {
      setFailure((err as { message: string }).message);
    }
  }

  const edited = open && open !== 'new' ? open : null;
  const show = (c: Campaign | 'new') => { setFailure(''); setSizes(c === 'new' ? 'S, M, L, XL' : c.sizes.join(', ')); setOpen(c); };
  const exportCsv = () => download('commandes.csv', toCsv([
    ['Nom', 'Prénom', 'Téléphone', 'Campagne', 'Taille', 'Quantité', 'Total', 'Statut'],
    ...shown.map((o) => [o.lastName, o.firstName, o.phone, title(o.campaignId), o.size, o.quantity, o.unitPrice * o.quantity, orderStatuses[o.status]]),
  ]));

  const row = (label: string, value: string, tone = '') => (
    <p className="flex justify-between text-sm"><span className="text-ink-soft">{label}</span><span className={`font-mono font-bold ${tone}`}>{value}</span></p>
  );

  return (
    <div className="space-y-5">
      <PageHeader title="Commandes & Campagnes" subtitle="Achats groupés (kimonos, équipements) ouverts par lien public." add={canWrite ? { label: 'Nouvelle campagne', onClick: () => show('new') } : undefined} />
      {!canWrite && <p className="rounded-md bg-secondary-subtle px-4 py-3 text-sm text-secondary">Consultation seule.</p>}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat label="Campagnes" value={campaigns.length} hint={`${campaigns.filter((c) => c.active && c.deadline >= today()).length} active(s)`} />
        <Stat label="Commandes" value={orders.length} hint="Toutes campagnes" />
        <Stat label="Chiffre d’affaires" value={money(sales)} hint="Total des commandes" />
        <Stat label="Bénéfice du club" value={money(profit)} hint="Marge unitaire × quantités" />
      </div>
      <Tabs value={tab} onChange={setTab} items={[{ id: 'campaigns', label: `Campagnes (${campaigns.length})` }, { id: 'orders', label: `Commandes (${orders.length})` }]} />
      {!open && <Alert text={failure} />}
      {copied && <p role="status" className="break-all text-sm text-success">{copied}</p>}

      {tab === 'campaigns' ? (
        campaigns.length === 0 ? <StateView title="Aucune campagne." /> : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {campaigns.map((c) => {
              const expired = c.deadline < today();
              const count = orders.filter((o) => o.campaignId === c.id).length;
              return (
                <article key={c.id} className="table-card">
                  {c.image ? <img src={c.image} alt="" className="h-36 w-full object-cover" /> : <div className="flex h-36 items-center justify-center bg-sunken text-xs text-ink-muted">Image de la campagne</div>}
                  <div className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-bold">{c.title}</h2>
                      <Badge tone={expired || !c.active ? 'neutral' : 'success'}>{expired ? 'Expirée' : c.active ? 'Active' : 'Inactive'}</Badge>
                    </div>
                    {row('Prix de vente', money(c.price))}{row('Prix de revient', money(c.cost), 'text-ink-soft')}
                    {row('Marge unitaire', `+ ${money(c.price - c.cost)}`, 'text-success')}{row('Date limite', date(c.deadline))}{row('Commandes', String(count))}
                    <div className="flex items-center gap-3 border-t border-line pt-3">
                      <Button variant="outline" onClick={() => copy(c.id)}>Copier le lien</Button>
                      <Link className="text-sm underline" to={`/commande/${c.id}`}>Ouvrir</Link>
                      {canWrite && (
                        <span className="ml-auto flex gap-3">
                          <button type="button" aria-label="Modifier" onClick={() => show(c)}><Pencil size={18} /></button>
                          <button type="button" aria-label="Supprimer" onClick={() => { if (window.confirm(`Supprimer « ${c.title} » ?`)) run(() => services.orders.removeCampaign(c.id)); }}><Trash2 size={18} /></button>
                        </span>
                      )}
                    </div>
                    {canWrite && (
                      <button type="button" role="switch" aria-checked={c.active} className="flex items-center gap-2 text-xs text-ink-soft" onClick={() => run(() => services.orders.setActive(c.id, !c.active))}>
                        <span className={`flex h-5 w-9 items-center rounded-full p-0.5 ${c.active ? 'justify-end bg-brand' : 'justify-start bg-line-strong'}`}><span className="h-4 w-4 rounded-full bg-white" /></span>
                        {c.active ? 'Campagne active' : 'Campagne désactivée'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : (
        <>
          <div className="flex flex-wrap gap-2 max-sm:flex-col">
            <select className="field" aria-label="Campagne" value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="">Toutes les campagnes</option>
              {campaigns.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
            <Button variant="outline" disabled={shown.length === 0} onClick={exportCsv}>Exporter en CSV</Button>
          </div>
          {shown.length === 0 ? <StateView title="Aucune commande." /> : (
            <Paginated items={shown} resetKey={filter}>
              {(rows) => (
                <div>
                  <MobileList items={rows.map((o) => ({
      key: o.id, title: `${o.firstName} ${o.lastName}`,
      aside: <Badge tone={o.status === 'pending' ? 'pending' : o.status === 'paid' ? 'info' : 'success'}>{orderStatuses[o.status]}</Badge>,
      lines: [`${o.phone} · ${title(o.campaignId)} · ${o.size} × ${o.quantity}`],
      big: money(o.unitPrice * o.quantity),
      actions: canWrite && <RowMenu label={`Actions pour ${o.firstName} ${o.lastName}`} items={[
        ...Object.entries(orderStatuses).filter(([k]) => k !== o.status).map(([k, v]) => ({ label: `Marquer « ${v} »`, onSelect: () => run(() => services.orders.setStatus(o.id, k as OrderStatus)) })),
        { label: 'Supprimer', danger: true, onSelect: () => { if (window.confirm('Supprimer cette commande ?')) run(() => services.orders.removeOrder(o.id)); } },
      ]} />,
    }))} />
                  <div className="table-card max-sm:hidden">
                    <div className="overflow-x-auto">
                      <table className="data-table">
                        <thead><tr>{['Acheteur', 'Téléphone', 'Campagne', 'Taille', 'Qté', 'Total', 'Statut', ''].map((h) => <th key={h}>{h}</th>)}</tr></thead>
                        <tbody>
                          {rows.map((o) => (
                            <tr key={o.id}>
                              <td>{o.firstName} {o.lastName}</td><td>{o.phone}</td><td>{title(o.campaignId)}</td>
                              <td>{o.size}</td><td>{o.quantity}</td><td>{money(o.unitPrice * o.quantity)}</td>
                              <td>
                                {canWrite ? (
                                  <select aria-label="Statut" className="rounded-sm border border-line p-1" value={o.status} onChange={(e) => run(() => services.orders.setStatus(o.id, e.target.value as OrderStatus))}>
                                    {Object.entries(orderStatuses).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                                  </select>
                                ) : orderStatuses[o.status]}
                              </td>
                              <td>{canWrite && <button type="button" className="text-danger underline" onClick={() => { if (window.confirm('Supprimer cette commande ?')) run(() => services.orders.removeOrder(o.id)); }}>Supprimer</button>}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </Paginated>
          )}
        </>
      )}

      {open && (
        <Modal title={edited ? 'Modifier la campagne' : 'Nouvelle campagne'} onClose={() => { setOpen(null); setFailure(''); }}>
          <form onSubmit={create} className="space-y-3">
            <Label text="Image (facultatif)"><input className={inputClass} type="file" name="image" accept="image/png,image/jpeg" /></Label>
            <Label text="Titre *"><input className={inputClass} name="title" defaultValue={edited?.title} required /></Label>
            <Label text="Description"><textarea className={`${inputClass} !h-20 py-2`} name="description" defaultValue={edited?.description} /></Label>
            <Label text="Prix de vente (FCFA) *"><input className={inputClass} name="price" defaultValue={edited?.price} type="number" min={0} step={1} required /></Label>
            <Label text="Prix de revient (FCFA) *"><input className={inputClass} name="cost" defaultValue={edited?.cost} type="number" min={0} step={1} required /></Label>
            <Label text="Tailles, séparées par des virgules *"><input className={inputClass} value={sizes} onChange={(e) => setSizes(e.target.value)} required /></Label>
            <Label text="Date limite *"><input className={inputClass} name="deadline" defaultValue={edited?.deadline} type="date" required /></Label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={edited?.active ?? true} /> Campagne active</label>
            <Alert text={failure} />
            <ModalFooter><Button variant="outline" onClick={() => setOpen(null)}>Annuler</Button><Button type="submit">{edited ? 'Enregistrer' : 'Créer la campagne'}</Button></ModalFooter>
          </form>
        </Modal>
      )}
    </div>
  );
}
