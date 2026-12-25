import { Chart } from '../components/Charts';
import { Button, Card, PageHeader, Stat, StateView } from '../components/ui';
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
  const labels = rows.map((r) => monthNames[r.month - 1].slice(0, 3));
  const plain = (v: number) => money(v).replace(' FCFA', '');
  const exportCsv = () => download(`analytique-${season.name}.csv`, toCsv([
    ['Mois', 'Encaissements', 'Dépenses', 'Solde net', 'Solde cumulé'],
    ...rows.map((r) => [monthNames[r.month - 1], r.income, r.expense, r.net, r.cumulated]),
  ]));

  return (
    <div className="space-y-5">
      <PageHeader title="Analytique" subtitle="Évolution mensuelle de la saison, de décembre à juillet.">
        <select className="field min-w-48" aria-label="Saison" value={season.id} onChange={(e) => select(e.target.value)}>
          {data.seasons.map((s) => <option key={s.id} value={s.id}>{s.name}{s.active ? ' (active)' : ''}</option>)}
        </select>
        <Button variant="outline" onClick={exportCsv}>Exporter en CSV (Power BI)</Button>
      </PageHeader>
      {income === 0 && expense === 0 ? <StateView title="Aucune donnée sur cette saison." /> : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Encaissements" value={money(income)} hint={`${rows.length} mois`} />
            <Stat label="Dépenses" value={money(expense)} hint={`${rows.length} mois`} />
            <Stat label="Solde net" value={`${income >= expense ? '+' : '−'} ${money(Math.abs(income - expense))}`} hint={income >= expense ? 'Excédent' : 'Déficit'} />
            <Stat label="Taux de couverture" value={`${coverage} %`} hint="Inscriptions payées" />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card><Chart title="Encaissements et dépenses par mois (FCFA)" labels={labels} series={[
              { name: 'Encaissements', color: '#2e3192', values: rows.map((r) => r.income) },
              { name: 'Dépenses', color: '#cc3426', values: rows.map((r) => r.expense) },
            ]} /></Card>
            <Card><Chart title="Solde net mensuel et solde cumulé (FCFA)" labels={labels} series={[
              { name: 'Solde net (axe gauche)', color: '#d4c80f', values: rows.map((r) => r.net) },
              { name: 'Solde cumulé (axe droit)', color: '#cc3426', values: rows.map((r) => r.cumulated), line: true, rightAxis: true },
            ]} /></Card>
          </div>
          <div className="table-card">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead><tr><th>Mois</th>{['Encaissements', 'Dépenses', 'Solde net', 'Solde cumulé'].map((h) => <th key={h} className="!text-right">{h}</th>)}</tr></thead>
                <tbody>{rows.map((r) => (
                  <tr key={r.month}>
                    <td>{monthNames[r.month - 1]}</td>
                    {[r.income, r.expense, r.net, r.cumulated].map((v, i) => <td key={i} className="text-right font-mono font-bold !text-ink">{plain(v)}</td>)}
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
