import { useState } from 'react';
import { Button, Card, StateView } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { services } from '../services';
import { expenseCategories, incomeCategories } from '../services/finance.types';
import { balance } from '../services/rules';
import { date, money } from './format';

const fetchAll = async () => {
  const [payments, operations, seasons, members] = await Promise.all([services.payments.list(), services.operations.list(), services.seasons.list(), services.members.list()]);
  return { payments, operations, seasons, members };
};

export function Balance() {
  const { data, error, reload } = useLoad(fetchAll);
  const [selected, setSelected] = useState('');
  if (error) return <StateView title={error} action={<Button onClick={reload}>Réessayer</Button>} />;
  if (!data) return <StateView title="Chargement…" />;
  const seasonId = selected || (data.seasons.find((s) => s.active)?.id ?? '');
  const result = balance(seasonId, data.payments, data.operations);
  const journal = [
    ...data.payments.filter((p) => p.seasonId === seasonId && p.status === 'validated').map((p) => {
      const m = data.members.find((x) => x.id === p.memberId);
      return { key: p.id, date: p.date, label: `Paiement · ${m ? `${m.firstName} ${m.lastName}` : '—'}`, amount: p.amount };
    }),
    ...data.operations.filter((o) => o.seasonId === seasonId).map((o) => ({ key: o.id, date: o.date, label: o.label, amount: o.kind === 'income' ? o.amount : -o.amount })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  const table = (title: string, categories: Record<string, string>, total: number) => (
    <Card>
      <h2 className="mb-2 font-semibold">{title}</h2>
      {Object.entries(categories).map(([code, label]) => <p key={code} className="flex justify-between text-sm"><span>{code} {label}</span><span>{money(result.byCategory[code] ?? 0)}</span></p>)}
      <p className="mt-2 flex justify-between border-t border-line pt-2 font-semibold"><span>Total</span><span>{money(total)}</span></p>
    </Card>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Bilan Financier</h1>
        <Button variant="outline" onClick={() => window.print()}>Imprimer le bilan</Button>
      </div>
      <select className="rounded-md border border-line px-3 py-2 text-sm" aria-label="Saison" value={seasonId} onChange={(e) => setSelected(e.target.value)}>
        {data.seasons.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
      <p className="text-xl">Solde net : <strong className={result.net >= 0 ? 'text-success' : 'text-danger'}>{result.net >= 0 ? '+' : '−'} {money(Math.abs(result.net))}</strong> ({result.net >= 0 ? 'excédent' : 'déficit'})</p>
      <div className="grid gap-3 md:grid-cols-2">{table('Charges', expenseCategories, result.expense)}{table('Produits', incomeCategories, result.income)}</div>
      {journal.length === 0 ? <StateView title="Aucune écriture." /> : (
        <Card>
          <h2 className="mb-2 font-semibold">Journal chronologique · {journal.length} écritures</h2>
          {journal.map((l) => <p key={l.key} className="flex justify-between gap-3 border-t border-line py-2 text-sm"><span>{date(l.date)} · {l.label}</span><span className="whitespace-nowrap">{l.amount > 0 ? '+' : '−'} {money(Math.abs(l.amount))}</span></p>)}
        </Card>
      )}
    </div>
  );
}
