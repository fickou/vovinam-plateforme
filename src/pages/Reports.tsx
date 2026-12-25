import { Button, Card, PageHeader, Stat, StateView } from '../components/ui';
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
    <div className="space-y-5">
      <PageHeader title="Rapports Financiers" subtitle="Synthèse de la saison et répartition des encaissements.">
        <select className="field min-w-48" aria-label="Saison" value={season.id} onChange={(e) => select(e.target.value)}>
          {data.seasons.map((s) => <option key={s.id} value={s.id}>{s.name}{s.active ? ' (active)' : ''}</option>)}
        </select>
        <Button onClick={() => window.print()}>Imprimer</Button>
      </PageHeader>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Recettes totales" value={money(result.income)} hint="Paiements validés et recettes diverses" />
        <Stat label="Dépenses" value={money(result.expense)} hint="Saison choisie" />
        <Stat label="Solde" value={signed} hint={result.net >= 0 ? 'Excédent' : 'Déficit'} />
        <Stat label="Paiements enregistrés" value={all.length} hint="Tous statuts" />
        <Stat label="Paiements validés" value={valid.length} hint={money(sum(valid))} />
        <Stat label="En attente de validation" value={pending.length} hint={money(sum(pending))} />
      </div>
      {valid.length === 0 ? <StateView title="Aucun paiement validé sur cette saison." /> : (
        <Card>
          <h2 className="mb-3 font-semibold">Répartition par mode de paiement</h2>
          {Object.entries(methods).map(([key, label]) => {
            const amount = sum(valid.filter((p) => p.method === key));
            const share = Math.round((amount / sum(valid)) * 100);
            return (
              <div key={key} className="py-2 text-sm">
                <p className="flex justify-between"><span className="font-semibold">{label}</span><span className="font-mono"><strong>{money(amount)}</strong> <span className="text-ink-muted">{share} %</span></span></p>
                <div className="mt-2 h-2 rounded-full bg-secondary" style={{ width: `${share}%` }} />
              </div>
            );
          })}
        </Card>
      )}
      <Card>
        <h2 className="mb-2 font-semibold">Résumé comptable</h2>
        {[['Total des encaissements validés', money(sum(valid))], ['Recettes diverses', money(result.income - sum(valid))], ['Total des dépenses', `− ${money(result.expense)}`], ['Solde de la saison', signed]]
          .map(([k, v]) => <p key={k} className="flex justify-between border-t border-line py-3 text-sm"><span>{k}</span><span className="font-mono font-bold">{v}</span></p>)}
      </Card>
    </div>
  );
}
