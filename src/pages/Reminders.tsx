import { useState } from 'react';
import { access } from '../auth/permissions';
import { Button, Card, StateView } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { services } from '../services';
import { lateMembers } from '../services/rules';
import type { Role } from '../types';
import { date, money, monthNames, today, whatsappLink } from './format';

const fetchAll = async () => {
  const [payments, members, seasons, reminders] = await Promise.all([services.payments.list(), services.members.list(), services.seasons.list(), services.reminders.list()]);
  return { payments, members, reminders, season: seasons.find((s) => s.active) };
};
const tabs = ['En retard', 'Tuteurs', 'Historique'] as const;

export function Reminders({ role }: { role: Role }) {
  const { data, error, reload } = useLoad(fetchAll);
  const [tab, setTab] = useState<(typeof tabs)[number]>('En retard');
  const canWrite = access(role, 'finance') === 'write';

  if (error) return <StateView title={error} action={<Button onClick={reload}>Réessayer</Button>} />;
  if (!data) return <StateView title="Chargement…" />;
  const { season, reminders } = data;
  if (!season) return <StateView title="Aucune saison active." />;
  const late = lateMembers(data.members, season, data.payments, today());
  const shown = tab === 'Tuteurs' ? late.filter((l) => l.member.guardianPhone) : late;

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Relances</h1>
      <p className="text-sm text-ink-soft">Retards de la saison {season.name}, jusqu’au mois courant.</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <Card><p className="text-sm">Membres en retard</p><p className="text-2xl font-bold">{late.length}</p></Card>
        <Card><p className="text-sm">Montant total dû</p><p className="text-2xl font-bold">{money(late.reduce((s, l) => s + l.amount, 0))}</p></Card>
        <Card><p className="text-sm">Relances envoyées</p><p className="text-2xl font-bold">{reminders.length}</p></Card>
      </div>
      <div className="flex gap-2">{tabs.map((t) => <Button key={t} variant={t === tab ? 'primary' : 'outline'} onClick={() => setTab(t)}>{t}</Button>)}</div>
      {tab === 'Historique' ? (
        <>
          {reminders.length === 0 && <StateView title="Aucune relance enregistrée." />}
          {reminders.map((r) => {
            const m = data.members.find((x) => x.id === r.memberId);
            return <Card key={r.id}><p className="text-sm">{date(r.date)} · {m?.firstName} {m?.lastName} · {money(r.amount)}</p></Card>;
          })}
          {canWrite && reminders.length > 0 && <Button variant="outline" onClick={async () => { if (window.confirm('Vider l’historique ?')) { await services.reminders.clear(); reload(); } }}>Vider l’historique</Button>}
        </>
      ) : (
        <>
          {shown.length === 0 && <StateView title="Aucun retard." />}
          {shown.map(({ member, registration, months, amount }) => {
            const phone = tab === 'Tuteurs' ? member.guardianPhone : member.phone;
            const items = [registration ? 'Inscription' : '', ...months.map((m) => monthNames[m - 1])].filter(Boolean).join(' + ');
            const last = reminders.find((r) => r.memberId === member.id);
            const message = `Bonjour, rappel du club Vovinam UGB pour ${member.firstName} ${member.lastName} : ${items}, soit ${money(amount)}.`;
            return (
              <Card key={member.id}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div><p className="font-semibold">{member.firstName} {member.lastName}</p><p className="text-sm text-ink-soft">{items} · {money(amount)} · Dernière relance : {last ? date(last.date) : 'jamais'}</p></div>
                  {canWrite && phone && (
                    <a className="rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white" href={whatsappLink(phone, message)} target="_blank" rel="noopener noreferrer"
                      onClick={async () => { await services.reminders.record({ memberId: member.id, seasonId: season.id, amount, date: today() }); reload(); }}>Relancer sur WhatsApp</a>
                  )}
                </div>
              </Card>
            );
          })}
        </>
      )}
    </div>
  );
}
