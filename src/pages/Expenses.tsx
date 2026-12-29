import { Paginated } from '../components/Paginated';
import { MobileList } from '../components/MobileList';
import { useState, type FormEvent } from 'react';
import { access } from '../auth/permissions';
import { RowMenu } from '../components/RowMenu';
import { inputClass, Label, Modal, ModalFooter } from '../components/Modal';
import { Badge, Button, PageHeader, Stat, StateView } from '../components/ui';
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
    <div className="space-y-5">
      <PageHeader title="Dépenses" subtitle="Sorties d’argent et recettes diverses (hors cotisations)." add={canWrite ? { label: 'Nouvelle opération', onClick: () => { setKind('expense'); setOpen(true); } } : undefined} />
      <div className="grid grid-cols-2 gap-4">
        <Stat label="Total des dépenses" value={money(total('expense'))} hint="Opérations de sortie" />
        <Stat label="Total des recettes diverses" value={money(total('income'))} hint="Hors cotisations et paiements" />
      </div>
      <input className="field w-full sm:w-72" placeholder="Rechercher une opération…" aria-label="Rechercher" value={query} onChange={(e) => setQuery(e.target.value)} />
      {shown.length === 0 ? <StateView title="Aucune opération." /> : (
        <Paginated items={shown} resetKey={query}>
          {(rows) => (
            <div>
              <MobileList items={rows.map((o) => ({
      key: o.id, title: o.label,
      aside: canWrite && <RowMenu label={`Actions pour ${o.label}`} items={[{ label: 'Supprimer', danger: true, onSelect: async () => { if (window.confirm(`Supprimer « ${o.label} » ?`)) { await services.operations.remove(o.id); reload(); } } }]} />,
      lines: [`${o.category} · ${categoryNames[o.category]} · ${date(o.date)}`,
        <span className="flex items-center justify-between gap-2"><Badge tone={o.kind === 'income' ? 'success' : 'danger'}>{o.kind === 'income' ? 'Recette' : 'Dépense'}</Badge>
          <strong className={`font-mono text-lg ${o.kind === 'income' ? 'text-success' : 'text-danger'}`}>{o.kind === 'income' ? '+' : '−'} {money(o.amount)}</strong></span>],
    }))} />
              <div className="table-card max-sm:hidden">
                <div className="overflow-x-auto">
                  <table className="data-table">
                    <thead><tr>{['Libellé', 'Catégorie', 'Saison', 'Date', 'Type · montant', ''].map((h) => <th key={h}>{h}</th>)}</tr></thead>
                    <tbody>{rows.map((o) => (
                      <tr key={o.id}>
                        <td>{o.label}</td><td>{o.category} · {categoryNames[o.category]}</td><td>{data.seasons.find((s) => s.id === o.seasonId)?.name}</td><td>{date(o.date)}</td>
                        <td><span className="flex items-center gap-3">
                          <Badge tone={o.kind === 'income' ? 'success' : 'danger'}>{o.kind === 'income' ? 'Recette' : 'Dépense'}</Badge>
                          <span className={`font-mono font-bold ${o.kind === 'income' ? 'text-success' : 'text-danger'}`}>{o.kind === 'income' ? '+' : '−'} {money(o.amount)}</span>
                        </span></td>
                        <td>{canWrite && <RowMenu label={`Actions pour ${o.label}`} items={[{ label: 'Supprimer', danger: true, onSelect: async () => { if (window.confirm(`Supprimer « ${o.label} » ?`)) { await services.operations.remove(o.id); reload(); } } }]} />}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
                <p className="table-foot">{shown.length} opération(s)</p>
              </div>
            </div>
          )}
        </Paginated>
      )}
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
            <ModalFooter><Button variant="outline" onClick={() => setOpen(false)}>Annuler</Button><Button type="submit">Enregistrer</Button></ModalFooter>
          </form>
        </Modal>
      )}
    </div>
  );
}
