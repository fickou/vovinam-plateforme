import { Link } from 'react-router-dom';
import { access } from '../auth/permissions';
import { Button, Card, StateView } from '../components/ui';
import { balance, lateMembers } from '../services/rules';
import type { Role } from '../types';
import { date, money, today } from './format';
import { useFinance } from './useFinance';

export function Dashboard({ role }: { role: Role }) {
  const { data, error, reload, season } = useFinance();
  if (error) return <StateView title={error} action={<Button onClick={reload}>Réessayer</Button>} />;
  if (!data) return <StateView title="Chargement…" />;
  if (!season) return <StateView title="Aucune saison active." />;
  const result = balance(season.id, data.payments, data.operations);
  const validated = data.payments.filter((p) => p.seasonId === season.id && p.status === 'validated').reduce((s, p) => s + p.amount, 0);
  const pending = data.payments.filter((p) => p.seasonId === season.id && p.status === 'pending').length;
  const late = lateMembers(data.members, season, data.payments, today()).length;
  const signed = `${result.net >= 0 ? '+' : '−'} ${money(Math.abs(result.net))}`;
  const kpi = (label: string, value: string, hint = '') => <Card><p className="text-sm">{label}</p><p className="text-2xl font-bold">{value}</p><p className="text-xs text-ink-muted">{hint}</p></Card>;

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Tableau de bord</h1>
      <div className="grid gap-3 sm:grid-cols-4">
        {kpi('Membres actifs', String(data.members.filter((m) => m.status === 'active').length), `sur ${data.members.length} inscrits`)}
        {kpi('Paiements validés', money(validated))}
        {kpi('Dépenses', money(result.expense))}
        {kpi('Solde net', signed, result.net >= 0 ? 'Excédent' : 'Déficit')}
      </div>
      <Card>
        <h2 className="font-semibold">Saison {season.name}</h2>
        <p className="text-sm">{date(season.start)} → {date(season.end)} · Inscription {money(season.registrationFee)} · Mensualité {money(season.monthlyFee)} · Total {money(season.annualTotal)}</p>
        <Link className="text-sm underline" to="/app/bilan">Consulter le bilan financier →</Link>
      </Card>
      {access(role, 'finance') === 'write' && (
        <Card>
          <h2 className="font-semibold">À traiter</h2>
          <p className="py-1 text-sm">{pending} paiement(s) en attente de validation · <Link className="underline" to="/app/paiements">Valider</Link></p>
          <p className="py-1 text-sm">{late} membre(s) en retard de paiement · <Link className="underline" to="/app/relances">Relancer</Link></p>
        </Card>
      )}
      <Card>
        <h2 className="font-semibold">Accès rapides</h2>
        <div className="flex flex-wrap gap-4 text-sm underline">
          <Link to="/app/membres">Membres</Link><Link to="/app/paiements">Paiements</Link><Link to="/app/rapports">Rapports</Link><Link to="/app/relances">Relances</Link>
        </div>
      </Card>
    </div>
  );
}
