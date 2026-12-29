import { Paginated } from '../components/Paginated';
import { useState } from 'react';
import { Badge, Button, Card, PageHeader, Stat, StateView } from '../components/ui';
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

  const table = (title: string, tag: 'Sorties' | 'Entrées', categories: Record<string, string>, total: number) => (
    <div>
      <p className="flex items-center justify-between border-b border-line pb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">{title}<Badge tone={tag === 'Entrées' ? 'success' : 'danger'}>{tag}</Badge></p>
      {Object.entries(categories).map(([code, label]) => {
        const value = result.byCategory[code] ?? 0;
        return (
          <p key={code} className="flex items-center gap-4 border-b border-line py-3 text-sm">
            <span className="w-8 font-mono text-xs text-ink-muted">{code}</span><span className="flex-1">{label}</span>
            <span className={`font-mono ${value ? 'font-bold' : 'text-ink-muted'}`}>{money(value)}</span>
          </p>
        );
      })}
      <p className="flex justify-between pt-3 text-sm font-bold"><span>Total {title.toLowerCase()}</span><span className="font-mono">{money(total)}</span></p>
    </div>
  );

  return (
    <div className="space-y-5">
      <PageHeader title="Bilan Financier" subtitle="Compte de résultat simplifié et journal des écritures.">
        <select className="field" aria-label="Saison" value={seasonId} onChange={(e) => setSelected(e.target.value)}>
          {data.seasons.map((s) => <option key={s.id} value={s.id}>{s.name}{s.active ? ' (active)' : ''}</option>)}
        </select>
        <Button onClick={() => window.print()}>Imprimer le bilan</Button>
      </PageHeader>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Entrées" value={money(result.income)} hint="Paiements validés et recettes diverses" />
        <Stat label="Sorties" value={money(result.expense)} hint="Dépenses de la saison" />
        <Stat label="Solde net" value={`${result.net >= 0 ? '+' : '−'} ${money(Math.abs(result.net))}`} hint={result.net >= 0 ? 'Excédent' : 'Déficit'} />
      </div>
      <Card>
        <h2 className="mb-4 font-semibold">Compte de résultat simplifié</h2>
        <div className="grid gap-6 md:grid-cols-2">{table('Charges', 'Sorties', expenseCategories, result.expense)}{table('Produits', 'Entrées', incomeCategories, result.income)}</div>
      </Card>
      {journal.length === 0 ? <StateView title="Aucune écriture." /> : (
        <Card>
          <h2 className="mb-2 flex justify-between font-semibold">Journal chronologique <span className="text-xs font-normal text-ink-muted">{journal.length} écritures</span></h2>
          <Paginated items={journal} resetKey={seasonId}>
            {(rows) => (
              rows.map((l) => (
                <p key={l.key} className="flex flex-wrap items-center gap-4 border-t border-line py-3 text-sm">
                  <span className="w-24 text-ink-soft">{date(l.date)}</span>
                  <Badge tone={l.amount > 0 ? 'success' : 'danger'}>{l.amount > 0 ? 'Entrée' : 'Sortie'}</Badge>
                  <span className="flex-1 font-semibold">{l.label}</span>
                  <span className={`font-mono font-bold ${l.amount > 0 ? 'text-success' : 'text-danger'}`}>{l.amount > 0 ? '+' : '−'} {money(Math.abs(l.amount))}</span>
                </p>
              ))
            )}
          </Paginated>
        </Card>
      )}
    </div>
  );
}
