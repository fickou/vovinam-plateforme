import { Button, Card, StateView } from '../components/ui';
import { monthly } from '../services/rules';
import { download, toCsv } from './csv';
import { money, monthNames } from './format';
import { useFinance } from './useFinance';

export function Analytics() {
  const { data, error, reload, season, select } = useFinance();
  if (error) return <StateView title={error} action={<Button onClick={reload}>Réessayer</Button>} />;
  if (!data) return <StateView title="Chargement…" />;
  if (!season) return <StateView title="Aucune saison." />;
  const rows = monthly(season, data.payments, data.operations);
  const income = rows.reduce((s, r) => s + r.income, 0);
  const expense = rows.reduce((s, r) => s + r.expense, 0);
  const active = data.members.filter((m) => m.status === 'active' || m.status === 'new');
  const registered = active.filter((m) => data.payments.some((p) => p.memberId === m.id && p.seasonId === season.id && p.type === 'registration' && p.status === 'validated'));
  const coverage = active.length ? Math.round((registered.length / active.length) * 100) : 0;
  const max = Math.max(1, ...rows.flatMap((r) => [r.income, r.expense]));
  const exportCsv = () => download(`analytique-${season.name}.csv`, toCsv([
    ['Mois', 'Encaissements', 'Dépenses', 'Solde net', 'Solde cumulé'],
    ...rows.map((r) => [monthNames[r.month - 1], r.income, r.expense, r.net, r.cumulated]),
  ]));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Analytique</h1>
        <Button variant="outline" onClick={exportCsv}>Exporter en CSV (Power BI)</Button>
      </div>
      <select className="rounded-md border border-line px-3 py-2 text-sm" aria-label="Saison" value={season.id} onChange={(e) => select(e.target.value)}>
        {data.seasons.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
      {income === 0 && expense === 0 ? <StateView title="Aucune donnée sur cette saison." /> : (
        <>
          <div className="grid gap-3 sm:grid-cols-4">
            <Card><p className="text-sm">Encaissements</p><p className="text-2xl font-bold">{money(income)}</p></Card>
            <Card><p className="text-sm">Dépenses</p><p className="text-2xl font-bold">{money(expense)}</p></Card>
            <Card><p className="text-sm">Solde net</p><p className="text-2xl font-bold">{money(income - expense)}</p></Card>
            <Card><p className="text-sm">Taux de couverture</p><p className="text-2xl font-bold">{coverage} %</p><p className="text-xs">Inscriptions payées</p></Card>
          </div>
          <Card>
            <h2 className="font-semibold">Encaissements (bleu) et dépenses (rouge) par mois</h2>
            <div className="mt-3 flex h-48 items-end gap-2" aria-hidden="true">
              {rows.map((r) => (
                <div key={r.month} className="flex h-full flex-1 flex-col justify-end text-center text-xs">
                  <div className="flex flex-1 items-end justify-center gap-1">
                    <div className="w-1/3 bg-secondary" style={{ height: `${(r.income / max) * 100}%` }} />
                    <div className="w-1/3 bg-brand" style={{ height: `${(r.expense / max) * 100}%` }} />
                  </div>
                  {monthNames[r.month - 1].slice(0, 3)}
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <div className="overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left text-sm">
                <thead><tr>{['Mois', 'Encaissements', 'Dépenses', 'Solde net', 'Solde cumulé'].map((h) => <th key={h} className="p-2">{h}</th>)}</tr></thead>
                <tbody>{rows.map((r) => (
                  <tr key={r.month} className="border-t border-line">
                    <td className="p-2">{monthNames[r.month - 1]}</td>
                    {[r.income, r.expense, r.net, r.cumulated].map((v, i) => <td key={i} className="p-2">{money(v)}</td>)}
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
