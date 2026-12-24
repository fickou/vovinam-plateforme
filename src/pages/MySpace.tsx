import { Badge, Button, Card, StateView } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { services } from '../services';
import { money, seasonMonths } from './format';

const fetchSpace = () => services.me.space();
const monthNames = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

export function MySpace() {
  const { data, error, reload } = useLoad(fetchSpace);
  if (error) return <StateView title={error} action={<Button onClick={reload}>Réessayer</Button>} />;
  if (!data) return <StateView title="Chargement…" />;
  const { member, season, payments } = data;
  if (!season) return <StateView title="Aucune saison active." />;
  if (!member) return <StateView title="Votre compte n’est pas encore relié à une fiche membre. Contactez le bureau pour vérifier votre nom et votre prénom." />;

  const registration = payments.find((p) => p.type === 'registration');
  const months = seasonMonths(season.start, season.end);
  const paid = payments.filter((p) => p.type === 'monthly' && p.status === 'validated').length;
  const total = payments.filter((p) => p.status === 'validated').reduce((sum, p) => sum + p.amount, 0);
  const badge = (status?: string) => status === 'validated' ? <Badge tone="success">Payé</Badge>
    : status === 'pending' ? <Badge tone="pending">En attente</Badge> : <Badge tone="danger">Impayé</Badge>;

  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-3xl font-bold">Mon Espace Pratiquant</h1>
      <p className="text-ink-soft">{member.firstName} {member.lastName} · Saison {season.name}</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <Card><p className="text-sm">Inscription</p>{badge(registration?.status)}<p>{money(season.registrationFee)}</p></Card>
        <Card><p className="text-sm">Mois payés</p><p className="text-2xl font-bold">{paid} / {months.length}</p></Card>
        <Card><p className="text-sm">Total versé</p><p className="text-2xl font-bold">{money(total)}</p></Card>
      </div>
      <Card>
        <h2 className="mb-2 font-semibold">Mensualités de la saison</h2>
        <ul className="divide-y divide-line">
          {months.map((m) => (
            <li key={m} className="flex justify-between py-2 text-sm">
              <span>{monthNames[m - 1]}</span>{badge(payments.find((p) => p.month === m)?.status)}
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <h2 className="font-semibold">Payer par Wave</h2>
        <p className="text-sm">Compte du club (démo) : 77 000 00 00. Après paiement, envoyez votre justificatif au club.</p>
      </Card>
    </div>
  );
}
