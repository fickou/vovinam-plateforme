import { Badge, Button, Card, PageHeader, Stat, StateView } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { GradeList } from '../components/GradeList';
import { WaveAccount } from '../components/WaveAccount';
import { services } from '../services';
import { money, monthNames, seasonMonths, whatsappLink } from './format';

const fetchSpace = async () => {
  const [space, settings] = await Promise.all([services.me.space(), services.settings.get()]);
  const grades = space.member ? await services.records.grades(space.member.id) : [];
  return { ...space, grades, clubPhone: settings.phone };
};

export function MySpace() {
  const { data, error, reload } = useLoad(fetchSpace);
  if (error) return <StateView title={error} action={<Button onClick={reload}>Réessayer</Button>} />;
  if (!data) return <StateView title="Chargement…" />;
  const { member, season, payments, clubPhone, grades } = data;
  if (!season) return <StateView title="Aucune saison active." />;
  if (!member) return <StateView title="Votre compte n’est pas encore relié à une fiche membre. Contactez le bureau : votre fiche doit porter la même adresse e-mail que votre compte." />;

  const registration = payments.find((p) => p.type === 'registration');
  const months = seasonMonths(season.start, season.end);
  const paid = payments.filter((p) => p.type === 'monthly' && p.status === 'validated').length;
  const total = payments.filter((p) => p.status === 'validated').reduce((sum, p) => sum + p.amount, 0);
  const badge = (status?: string) => status === 'validated' ? <Badge tone="success">Payé</Badge>
    : status === 'pending' ? <Badge tone="pending">En attente</Badge> : <Badge tone="neutral">Impayé</Badge>;

  return (
    <div className="space-y-5">
      <PageHeader title="Mon Espace Pratiquant" subtitle="Suivi de votre inscription et de vos mensualités."><Badge tone="info">Saison active</Badge></PageHeader>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Statut d’inscription" value={registration?.status === 'validated' ? 'Payée' : registration ? 'En attente' : 'Impayée'} hint={money(season.registrationFee)} />
        <Stat label="Mois payés" value={`${paid} / ${months.length}`} hint={`Saison ${season.name}`} />
        <Stat label="Total versé" value={money(total)} hint="Paiements validés" />
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2.3fr)_minmax(0,1fr)]">
        <Card>
          <h2 className="mb-4 font-semibold">Mensualités de la saison</h2>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {months.map((m) => {
              const payment = payments.find((p) => p.month === m);
              const tone = payment?.status === 'validated' ? 'border-success bg-success-subtle' : payment ? 'border-pending bg-pending-subtle' : 'border-line';
              return (
                <li key={m} className={`space-y-2 rounded-md border p-3 ${tone}`}>
                  <p className="text-sm font-semibold">{monthNames[m - 1]}</p>
                  {badge(payment?.status)}
                  <p className="font-mono text-sm font-bold">{payment ? money(payment.amount) : '–'}</p>
                </li>
              );
            })}
          </ul>
        </Card>
        <Card className="space-y-3">
          <h2 className="font-semibold">Payer par Wave</h2>
          <WaveAccount />
          <p className="text-sm text-ink-soft">Après paiement, envoyez votre justificatif au club.</p>
          <a className="block rounded-md bg-brand px-4 py-2.5 text-center text-sm font-semibold text-white" target="_blank" rel="noopener noreferrer"
            href={whatsappLink(clubPhone, `Bonjour, voici le justificatif Wave de ${member.firstName} ${member.lastName}.`)}>Envoyer le justificatif (WhatsApp)</a>
        </Card>
      </div>
      <Card>
        <h2 className="mb-2 font-semibold">Mes grades</h2>
        <GradeList grades={grades} />
      </Card>
    </div>
  );
}
