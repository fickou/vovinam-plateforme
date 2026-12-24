import { useState, type FormEvent } from 'react';
import { access } from '../auth/permissions';
import { inputClass, Label, Modal } from '../components/Modal';
import { Button, Card, StateView } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { services } from '../services';
import { expenseCategories, incomeCategories, type Operation } from '../services/finance.types';
import type { Role } from '../types';
import { date, money, today } from './format';

const fetchAll = async () => {
  const [operations, seasons] = await Promise.all([services.operations.list(), services.seasons.list()]);
  return { operations, seasons };
};
const categoryNames: Record<string, string> = { ...expenseCategories, ...incomeCategories };

export function Expenses({ role }: { role: Role }) {
  const { data, error, reload } = useLoad(fetchAll);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<Operation['kind']>('expense');
  const canWrite = access(role, 'finance') === 'write';

  if (error) return <StateView title={error} action={<Button onClick={reload}>Réessayer</Button>} />;
  if (!data) return <StateView title="Chargement…" />;
  const total = (k: Operation['kind']) => data.operations.filter((o) => o.kind === k).reduce((s, o) => s + o.amount, 0);
  const shown = data.operations.filter((o) => o.label.toLowerCase().includes(query.trim().toLowerCase()));

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    await services.operations.add({
      kind, label: String(f.get('label')).trim(), category: String(f.get('category')),
      seasonId: String(f.get('seasonId')), amount: Number(f.get('amount')), date: String(f.get('date')),
    });
    setOpen(false);
    reload();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Dépenses</h1>
        {canWrite && <Button onClick={() => { setKind('expense'); setOpen(true); }}>Nouvelle opération</Button>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Card><p className="text-sm">Total des dépenses</p><p className="text-2xl font-bold">{money(total('expense'))}</p></Card>
        <Card><p className="text-sm">Total des recettes diverses</p><p className="text-2xl font-bold">{money(total('income'))}</p></Card>
      </div>
      <input className="rounded-md border border-line px-3 py-2 text-sm" placeholder="Rechercher une opération…" aria-label="Rechercher" value={query} onChange={(e) => setQuery(e.target.value)} />
      {shown.length === 0 && <StateView title="Aucune opération." />}
      {shown.map((o) => (
        <Card key={o.id}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><p className="font-semibold">{o.label}</p><p className="text-xs text-ink-muted">{o.category} · {categoryNames[o.category]} · {data.seasons.find((s) => s.id === o.seasonId)?.name} · {date(o.date)}</p></div>
            <div className="flex items-center gap-3">
              <span className={o.kind === 'income' ? 'text-success' : 'text-danger'}>{o.kind === 'income' ? '+' : '−'} {money(o.amount)}</span>
              {canWrite && <Button variant="outline" onClick={async () => { if (window.confirm(`Supprimer « ${o.label} » ?`)) { await services.operations.remove(o.id); reload(); } }}>Supprimer</Button>}
            </div>
          </div>
        </Card>
      ))}
      {open && (
        <Modal title="Nouvelle opération" onClose={() => setOpen(false)}>
          <form onSubmit={submit} className="space-y-3">
            <Label text="Type d’opération">
              <select className={inputClass} value={kind} onChange={(e) => setKind(e.target.value as Operation['kind'])}>
                <option value="expense">Dépense</option><option value="income">Recette diverse</option>
              </select>
            </Label>
            <Label text="Libellé *"><input className={inputClass} name="label" required /></Label>
            <Label text="Catégorie *">
              <select key={kind} className={inputClass} name="category">
                {Object.entries(kind === 'expense' ? expenseCategories : incomeCategories).filter(([k]) => k !== '706').map(([k, v]) => <option key={k} value={k}>{k} · {v}</option>)}
              </select>
            </Label>
            <Label text="Saison *"><select className={inputClass} name="seasonId" defaultValue={data.seasons.find((s) => s.active)?.id}>{data.seasons.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Label>
            <Label text="Montant (FCFA) *"><input className={inputClass} name="amount" type="number" min={1} step={1} required /></Label>
            <Label text="Date *"><input className={inputClass} name="date" type="date" defaultValue={today()} required /></Label>
            <Button type="submit">Enregistrer</Button>
          </form>
        </Modal>
      )}
    </div>
  );
}
