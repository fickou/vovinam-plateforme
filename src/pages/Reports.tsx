import { Button, Card, StateView } from '../components/ui';
import { methods } from '../services/finance.types';
import { balance } from '../services/rules';
import { money } from './format';
import { useFinance } from './useFinance';

export function Reports() {
  const { data, error, reload, season, select } = useFinance();
  if (error) return <StateView title={error} action={<Button onClick={reload}>Réessayer</Button>} />;
  if (!data) return <StateView title="Chargement…" />;
  if (!season) return <StateView title="Aucune saison." />;
  const all = data.payments.filter((p) => p.seasonId === season.id);
  const valid = all.filter((p) => p.status === 'validated');
  const pending = all.filter((p) => p.status === 'pending');
  const sum = (list: typeof all) => list.reduce((s, p) => s + p.amount, 0);
  const result = balance(season.id, data.payments, data.operations);
  const signed = `${result.net >= 0 ? '+' : '−'} ${money(Math.abs(result.net))}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Rapports Financiers</h1>
        <Button variant="outline" onClick={() => window.print()}>Imprimer</Button>
      </div>
      <select className="rounded-md border border-line px-3 py-2 text-sm" aria-label="Saison" value={season.id} onChange={(e) => select(e.target.value)}>
        {data.seasons.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
      <div className="grid gap-3 sm:grid-cols-3">
        <Card><p className="text-sm">Recettes totales</p><p className="text-2xl font-bold">{money(result.income)}</p></Card>
        <Card><p className="text-sm">Dépenses</p><p className="text-2xl font-bold">{money(result.expense)}</p></Card>
        <Card><p className="text-sm">Solde</p><p className="text-2xl font-bold">{signed}</p></Card>
      </div>
      <Card><p className="text-sm">{all.length} paiements enregistrés · {valid.length} validés · {pending.length} en attente ({money(sum(pending))})</p></Card>
      {valid.length === 0 ? <StateView title="Aucun paiement validé sur cette saison." /> : (
        <Card>
          <h2 className="mb-2 font-semibold">Répartition par mode de paiement</h2>
          {Object.entries(methods).map(([key, label]) => {
            const amount = sum(valid.filter((p) => p.method === key));
            const share = Math.round((amount / sum(valid)) * 100);
            return (
              <div key={key} className="py-1 text-sm">
                <p className="flex justify-between"><span>{label}</span><span>{money(amount)} · {share} %</span></p>
                <div className="h-2 rounded-full bg-sunken"><div className="h-2 rounded-full bg-secondary" style={{ width: `${share}%` }} /></div>
              </div>
            );
          })}
        </Card>
      )}
      <Card>
        <h2 className="font-semibold">Résumé comptable</h2>
        {[['Total des encaissements validés', money(sum(valid))], ['Recettes diverses', money(result.income - sum(valid))], ['Total des dépenses', `− ${money(result.expense)}`], ['Solde de la saison', signed]]
          .map(([k, v]) => <p key={k} className="flex justify-between border-t border-line py-1 text-sm"><span>{k}</span><span>{v}</span></p>)}
      </Card>
    </div>
  );
}
