import { useState, type FormEvent } from 'react';
import { access } from '../auth/permissions';
import { inputClass, Label, Modal } from '../components/Modal';
import { Button, Card, StateView } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { services } from '../services';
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
  const [dialog, setDialog] = useState<'list' | 'entry' | 'expense' | null>(null);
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
  const line = (id: string, left: string, amount: number) => (
    <div key={id} className="flex items-center justify-between gap-3 border-t border-line py-2 text-sm">
      <span>{left}</span>
      <span className="flex items-center gap-3 whitespace-nowrap">{money(amount)}
        {canWrite && <button type="button" className="text-danger underline print:hidden" onClick={() => remove('cette ligne', () => services.cotisations.removeLine(id))}>Supprimer</button>}
      </span>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Cotisations</h1>
        <div className="flex gap-2 print:hidden">
          {list && (
            <Button variant="outline" onClick={() => exportListPng(list.title,
              [...entries.map((e): [string, number] => [`${e.lastName} ${e.firstName} · ${e.club}`, e.amount]),
                ...expenses.map((e): [string, number] => [`Dépense · ${e.description}`, -e.amount])],
              [['Total collecté', collected], ['Total dépensé', spent], ['Solde', collected - spent]])}>Exporter en PNG</Button>
          )}
          <Button variant="outline" onClick={() => window.print()}>Imprimer</Button>
          {canWrite && <Button onClick={() => setDialog('list')}>Nouvelle liste</Button>}
        </div>
      </div>
      {!list ? <StateView title="Aucune cotisation créée." /> : (
        <>
          <div className="flex flex-wrap gap-2 print:hidden">{data.lists.map((l) => <Button key={l.id} variant={l.id === list.id ? 'primary' : 'outline'} onClick={() => setSelected(l.id)}>{l.title}</Button>)}</div>
          <h2 className="text-xl font-semibold">{list.title}</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <Card><p className="text-sm">Total collecté</p><p className="text-2xl font-bold">{money(collected)}</p></Card>
            <Card><p className="text-sm">Total dépensé</p><p className="text-2xl font-bold">{money(spent)}</p></Card>
            <Card><p className="text-sm">Solde</p><p className="text-2xl font-bold">{money(collected - spent)}</p></Card>
          </div>
          <Card><h3 className="font-semibold">Entrées ({entries.length})</h3>{entries.map((e) => line(e.id, `${e.lastName} ${e.firstName} · ${e.club} · ${e.memberId ? 'Membre' : 'Externe'}`, e.amount))}</Card>
          <Card><h3 className="font-semibold">Dépenses ({expenses.length})</h3>{expenses.map((e) => line(e.id, `${date(e.date)} · ${e.description}`, e.amount))}</Card>
          {canWrite && (
            <div className="flex flex-wrap gap-2 print:hidden">
              <Button onClick={() => { setMemberId(''); setDialog('entry'); }}>Ajouter une entrée</Button>
              <Button variant="outline" onClick={() => setDialog('expense')}>Ajouter une dépense</Button>
              <Button variant="outline" onClick={() => remove(`la liste « ${list.title} » et ses lignes`, () => services.cotisations.removeList(list.id))}>Supprimer la liste</Button>
            </div>
          )}
        </>
      )}
      {dialog && (
        <Modal title={{ list: 'Nouvelle liste', entry: 'Nouvelle entrée', expense: 'Nouvelle dépense' }[dialog]} onClose={() => setDialog(null)}>
          <form onSubmit={submit} className="space-y-3">
            {dialog === 'list' && <Label text="Titre *"><input className={inputClass} name="title" required /></Label>}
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
            {dialog !== 'list' && <Label text="Montant (FCFA) *"><input className={inputClass} name="amount" type="number" min={1} step={1} required /></Label>}
            <Button type="submit">Ajouter</Button>
          </form>
        </Modal>
      )}
    </div>
  );
}
