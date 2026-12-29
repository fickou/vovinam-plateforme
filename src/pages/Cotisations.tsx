import { Paginated } from '../components/Paginated';
import { MobileList } from '../components/MobileList';
import { useState, type FormEvent } from 'react';
import { access } from '../auth/permissions';
import { Pencil, Trash2 } from 'lucide-react';
import { Tabs } from '../components/Tabs';
import { inputClass, Label, Modal, ModalFooter } from '../components/Modal';
import { Badge, Button, Card, PageHeader, StateView } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { services } from '../services';
import type { Entry, ListExpense } from '../services/finance.types';
import type { Role } from '../types';
import { exportListPng } from './exportPng';
import { date, money, today } from './format';

const fetchAll = async () => {
  const [all, members] = await Promise.all([services.cotisations.all(), services.members.list()]);
  return { ...all, members };
};

export function Cotisations({ role }: { role: Role }) {
  const { data, error, reload } = useLoad(fetchAll);
  const [selected, setSelected] = useState('');
  const [dialog, setDialog] = useState<'list' | 'rename' | 'entry' | 'expense' | null>(null);
  const [tab, setTab] = useState<'entries' | 'expenses'>('entries');
  const [memberId, setMemberId] = useState('');
  const canWrite = access(role, 'finance') === 'write';

  if (error) return <StateView title={error} action={<Button onClick={reload}>Réessayer</Button>} />;
  if (!data) return <StateView title="Chargement…" />;
  const list = data.lists.find((l) => l.id === selected) ?? data.lists[0];
  const entries = data.entries.filter((e) => e.listId === list?.id);
  const expenses = data.expenses.filter((e) => e.listId === list?.id);
  const collected = entries.reduce((s, e) => s + e.amount, 0);
  const spent = expenses.reduce((s, e) => s + e.amount, 0);
  const member = data.members.find((m) => m.id === memberId);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) ?? '').trim();
    if (dialog === 'list') await services.cotisations.addList(text('title'));
    else if (list && dialog === 'rename') await services.cotisations.renameList(list.id, text('title'));
    else if (list && dialog === 'entry') await services.cotisations.addEntry({ listId: list.id, memberId, firstName: text('firstName'), lastName: text('lastName'), club: text('club'), amount: Number(f.get('amount')) });
    else if (list) await services.cotisations.addExpense({ listId: list.id, description: text('description'), amount: Number(f.get('amount')), date: text('date') });
    setDialog(null);
    reload();
  }
  async function remove(label: string, action: () => Promise<void>) {
    if (!window.confirm(`Supprimer ${label} ?`)) return;
    await action();
    reload();
  }
  const trash = (id: string) => canWrite && (
    <button type="button" aria-label="Supprimer la ligne" className="text-ink-soft print:hidden" onClick={() => remove('cette ligne', () => services.cotisations.removeLine(id))}><Trash2 size={18} /></button>
  );
  const total = (label: string, value: number, tone = '') => (
    <div className="flex items-center justify-between gap-3 rounded-md bg-sunken p-4 sm:block"><p className="text-xs text-ink-muted">{label}</p><p className={`font-mono text-xl font-bold sm:mt-1 sm:text-2xl ${tone}`}>{money(value)}</p></div>
  );

  return (
    <div className="space-y-5">
      <PageHeader title="Cotisations" subtitle="Cagnottes ponctuelles : stages, événements, sorties." add={canWrite ? { label: 'Nouvelle liste', onClick: () => setDialog('list') } : undefined} />
      {!list ? <StateView title="Aucune cotisation créée." /> : (
        <div className="grid items-start gap-5 lg:grid-cols-[220px_minmax(0,1fr)]">
          <div className="print:hidden sm:hidden">
            <label className="block text-xs font-medium text-ink-soft">Liste de cotisation
              <select className="field mt-1.5 w-full" value={list.id} onChange={(e) => setSelected(e.target.value)}>{data.lists.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}</select>
            </label>
          </div>
          <Card className="!p-3 max-sm:hidden print:hidden">
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Listes</p>
            {data.lists.map((l) => (
              <button key={l.id} type="button" onClick={() => setSelected(l.id)}
                className={`block w-full rounded-md px-3 py-2.5 text-left text-sm ${l.id === list.id ? 'bg-secondary-subtle font-semibold' : ''}`}>{l.title}</button>
            ))}
          </Card>
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-3 text-lg font-bold">{list.title}
                {canWrite && <button type="button" aria-label="Renommer la liste" className="print:hidden" onClick={() => setDialog('rename')}><Pencil size={18} /></button>}
              </h2>
              <div className="flex items-center gap-2 print:hidden">
                <Button variant="outline" onClick={() => exportListPng(list.title,
                  [...entries.map((e): [string, number] => [`${e.lastName} ${e.firstName} · ${e.club}`, e.amount]),
                    ...expenses.map((e): [string, number] => [`Dépense · ${e.description}`, -e.amount])],
                  [['Total collecté', collected], ['Total dépensé', spent], ['Solde', collected - spent]])}>Exporter en PNG</Button>
                <button type="button" className="px-3 text-sm font-semibold" onClick={() => window.print()}>Imprimer</button>
                {canWrite && <button type="button" aria-label="Supprimer la liste" onClick={() => remove(`la liste « ${list.title} » et ses lignes`, () => services.cotisations.removeList(list.id))}><Trash2 size={18} /></button>}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {total('Total collecté', collected)}{total('Total dépensé', spent)}{total('Solde', collected - spent, collected >= spent ? 'text-success' : 'text-danger')}
            </div>
            <Tabs value={tab} onChange={setTab} items={[{ id: 'entries', label: `Entrées (${entries.length})` }, { id: 'expenses', label: `Dépenses (${expenses.length})` }]} />
            <Paginated items={(tab === 'entries' ? entries : expenses) as (Entry | ListExpense)[]} resetKey={`${list.id}|${tab}`}>
              {(rows) => (
                <div>
                  <MobileList items={tab === 'entries'
      ? (rows as Entry[]).map((e) => ({ key: e.id, title: `${e.firstName} ${e.lastName}`, aside: <Badge tone={e.memberId ? 'info' : 'neutral'}>{e.memberId ? 'Membre' : 'Externe'}</Badge>, lines: [e.club || '—'], big: money(e.amount), actions: trash(e.id) }))
      : (rows as ListExpense[]).map((e) => ({ key: e.id, title: e.description, lines: [date(e.date)], big: money(e.amount), actions: trash(e.id) }))} />
                  <div className="table-card max-sm:hidden">
                    <div className="overflow-x-auto">
                      {tab === 'entries' ? (
                        <table className="data-table">
                          <thead><tr>{['Nom', 'Prénom', 'Club', 'Origine', 'Montant', ''].map((h) => <th key={h}>{h}</th>)}</tr></thead>
                          <tbody>{(rows as Entry[]).map((e) => (
                            <tr key={e.id}><td>{e.lastName}</td><td>{e.firstName}</td><td>{e.club || '—'}</td>
                              <td><Badge tone={e.memberId ? 'info' : 'neutral'}>{e.memberId ? 'Membre' : 'Externe'}</Badge></td>
                              <td className="font-mono font-bold !text-ink">{money(e.amount)}</td><td>{trash(e.id)}</td></tr>
                          ))}</tbody>
                        </table>
                      ) : (
                        <table className="data-table">
                          <thead><tr>{['Description', 'Date', 'Montant', ''].map((h) => <th key={h}>{h}</th>)}</tr></thead>
                          <tbody>{(rows as ListExpense[]).map((e) => (
                            <tr key={e.id}><td>{e.description}</td><td>{date(e.date)}</td><td className="font-mono font-bold !text-ink">{money(e.amount)}</td><td>{trash(e.id)}</td></tr>
                          ))}</tbody>
                        </table>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </Paginated>
            {canWrite && (
              <Button variant="outline" className="print:hidden max-sm:w-full" onClick={() => { setMemberId(''); setDialog(tab === 'entries' ? 'entry' : 'expense'); }}>
                {tab === 'entries' ? 'Ajouter une entrée' : 'Ajouter une dépense'}
              </Button>
            )}
          </Card>
        </div>
      )}
      {dialog && (
        <Modal title={{ list: 'Nouvelle liste', rename: 'Renommer la liste', entry: 'Nouvelle entrée', expense: 'Nouvelle dépense' }[dialog]} onClose={() => setDialog(null)}>
          <form onSubmit={submit} className="space-y-3">
            {(dialog === 'list' || dialog === 'rename') && <Label text="Titre *"><input className={inputClass} name="title" required defaultValue={dialog === 'rename' ? list?.title : ''} /></Label>}
            {dialog === 'entry' && (
              <>
                <Label text="Membre (facultatif)">
                  <select className={inputClass} value={memberId} onChange={(e) => setMemberId(e.target.value)}>
                    <option value="">Personne externe</option>
                    {data.members.map((m) => <option key={m.id} value={m.id}>{m.firstName} {m.lastName}</option>)}
                  </select>
                </Label>
                <div key={memberId} className="space-y-3">
                  <Label text="Prénom *"><input className={inputClass} name="firstName" defaultValue={member?.firstName} required /></Label>
                  <Label text="Nom *"><input className={inputClass} name="lastName" defaultValue={member?.lastName} required /></Label>
                  <Label text="Club"><input className={inputClass} name="club" defaultValue={member ? 'UGB' : ''} /></Label>
                </div>
              </>
            )}
            {dialog === 'expense' && (
              <>
                <Label text="Description *"><input className={inputClass} name="description" required /></Label>
                <Label text="Date *"><input className={inputClass} name="date" type="date" defaultValue={today()} required /></Label>
              </>
            )}
            {(dialog === 'entry' || dialog === 'expense') && <Label text="Montant (FCFA) *"><input className={inputClass} name="amount" type="number" min={1} step={1} required /></Label>}
            <ModalFooter><Button variant="outline" onClick={() => setDialog(null)}>Annuler</Button><Button type="submit">Enregistrer</Button></ModalFooter>
          </form>
        </Modal>
      )}
    </div>
  );
}
