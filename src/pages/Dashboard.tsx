import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { access } from '../auth/permissions';
import { Badge, Button, Card, PageHeader, Stat, StateView } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { services } from '../services';
import { balance, lateMembers } from '../services/rules';
import type { Role } from '../types';
import { date, money, today } from './format';
import { useFinance } from './useFinance';

const fetchUsers = async () => {
  const [accounts, requests] = await Promise.all([services.users.accounts(), services.users.requests()]);
  return { accounts, requests };
};

export function Dashboard({ role }: { role: Role }) {
  const { data, error, reload, season } = useFinance();
  const users = useLoad(fetchUsers);
  const manages = access(role, 'roles') === 'write';

  if (error) return <StateView title={error} action={<Button onClick={reload}>Réessayer</Button>} />;
  if (manages && users.error) return <StateView title={users.error} action={<Button onClick={users.reload}>Réessayer</Button>} />;
  if (!data || (manages && !users.data)) return <StateView title="Chargement…" />;
  if (!season) return <StateView title="Aucune saison active." />;
  const result = balance(season.id, data.payments, data.operations);
  const validated = data.payments.filter((p) => p.seasonId === season.id && p.status === 'validated').reduce((s, p) => s + p.amount, 0);
  const pending = data.payments.filter((p) => p.seasonId === season.id && p.status === 'pending').length;
  const late = lateMembers(data.members, season, data.payments, today()).length;
  const requests = users.data?.requests.length ?? 0;
  const signed = `${result.net >= 0 ? '+' : '−'}${money(Math.abs(result.net))}`;
  const active = data.members.filter((m) => m.status === 'active').length;

  const todo = [
    ...(manages && requests ? [{ title: `${requests} demande(s) d’accès en attente`, hint: 'Comptes à approuver ou rejeter', to: '/app/utilisateurs', action: 'Examiner' }] : []),
    ...(!manages && access(role, 'finance') === 'write' && pending ? [{ title: `${pending} paiement(s) en attente de validation`, hint: 'Justificatifs Wave à vérifier', to: '/app/paiements', action: 'Valider' }] : []),
    ...(access(role, 'finance') === 'write' && late ? [{ title: `${late} membre(s) en retard de paiement`, hint: 'Relances WhatsApp disponibles', to: '/app/relances', action: 'Relancer' }] : []),
  ];
  const shortcuts = manages
    ? [['Membres', 'membres'], ['Utilisateurs', 'utilisateurs'], ['Saisons', 'saisons'], ['Bureau', 'bureau'], ['Site Public', 'site']]
    : [['Membres', 'membres'], ['Paiements', 'paiements'], ['Rapports', 'rapports'], ['Relances', 'relances']];
  const details = [
    ['Saison', season.name], ['Période', `${date(season.start)} → ${date(season.end)}`], ['Inscription', money(season.registrationFee)],
    ['Mensualité', money(season.monthlyFee)], ['Total annuel', money(season.annualTotal)],
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Tableau de bord" subtitle="Vue d’ensemble du club (données fictives)."><Badge tone="info">Saison active</Badge></PageHeader>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Membres actifs" value={active} hint={`sur ${data.members.length} inscrits`} />
        {manages ? (
          <>
            <Stat label="Demandes d’accès" value={requests} hint="en attente d’examen" />
            <Stat label="Comptes utilisateurs" value={users.data?.accounts.length ?? 0} hint="comptes actifs" />
            <Stat label="Saison active" value={season.name} hint="Saison en cours" />
          </>
        ) : (
          <>
            <Stat label="Paiements validés" value={money(validated)} />
            <Stat label="Dépenses" value={money(result.expense)} />
            <Stat label="Solde net" value={signed} hint={result.net >= 0 ? 'Excédent' : 'Déficit'} />
          </>
        )}
      </div>
      {manages && requests > 0 && (
        <p className="rounded-lg border border-success bg-success-subtle px-5 py-3 text-sm">
          {requests} demande(s) d’accès attendent votre validation. <Link to="/app/utilisateurs" className="underline">Ouvrir les demandes →</Link>
        </p>
      )}
      {!manages && (
        <p className={`rounded-lg border px-5 py-3 text-sm ${result.net >= 0 ? 'border-success bg-success-subtle' : 'border-danger bg-danger-subtle'}`}>
          Situation financière {result.net >= 0 ? 'positive' : 'négative'} : solde net de {signed}.
        </p>
      )}
      <div className="grid items-start gap-5 lg:grid-cols-[2fr_1fr]">
        <div className="flex flex-col gap-5">
          <Card className="max-lg:order-2">
            <h2 className="font-semibold">Saison active</h2>
            <dl className="mt-4 flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:gap-x-8">
              {details.map(([k, v]) => <div key={k} className="flex justify-between gap-3 lg:block"><dt className="text-xs text-ink-muted">{k}</dt><dd className="font-mono text-sm font-bold lg:mt-1">{v}</dd></div>)}
            </dl>
          </Card>
          {todo.length > 0 && (
            <Card>
              <h2 className="mb-3 font-semibold">À traiter</h2>
              {todo.map((t) => (
                <div key={t.to} className="flex items-center justify-between gap-3 border-t border-line py-3">
                  <div><p className="text-sm font-semibold">{t.title}</p><p className="text-xs text-ink-muted">{t.hint}</p></div>
                  <Link to={t.to} className="rounded-md border border-line-strong/70 px-4 py-2 text-sm font-semibold hover:bg-sunken">{t.action}</Link>
                </div>
              ))}
            </Card>
          )}
        </div>
        <Card>
          <h2 className="mb-3 font-semibold">Accès rapides</h2>
          {shortcuts.map(([label, to]) => (
            <Link key={to} to={`/app/${to}`} className="flex items-center justify-between border-t border-line py-3 text-sm font-semibold">{label}<ArrowRight size={16} aria-hidden="true" /></Link>
          ))}
        </Card>
      </div>
    </div>
  );
}
