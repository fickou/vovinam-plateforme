import { Paginated } from '../components/Paginated';
import { MobileList } from '../components/MobileList';
import { useState } from 'react';
import { access } from '../auth/permissions';
import { Tabs } from '../components/Tabs';
import { Badge, Button, PageHeader, Stat, StateView } from '../components/ui';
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
    <div className="space-y-5">
      <PageHeader title="Relances" subtitle="Retards calculés sur la saison active, jusqu’au mois courant." />
      <div className="grid grid-cols-3 gap-2 rounded-lg border border-line bg-raised p-4 text-center sm:hidden">
        {([[String(late.length), 'en retard'], [String(late.reduce((s, l) => s + l.amount, 0)), 'FCFA dus'], [String(reminders.length), 'relances']] as const).map(([value, label]) =>
          <p key={label}><span className="block font-mono text-xl font-bold">{value}</span><span className="text-xs text-ink-muted">{label}</span></p>)}
      </div>
      <div className="grid gap-4 max-sm:hidden sm:grid-cols-3">
        <Stat label="Membres en retard" value={late.length} hint="Inscription ou mensualités" />
        <Stat label="Montant total dû" value={money(late.reduce((s, l) => s + l.amount, 0))} hint="À régulariser" />
        <Stat label="Relances envoyées" value={reminders.length} hint="Historique" />
      </div>
      <Tabs value={tab} onChange={setTab} items={tabs.map((t) => ({ id: t, label: t }))} />
      {tab === 'Historique' ? (
        reminders.length === 0 ? <StateView title="Aucune relance enregistrée." /> : (
          <>
            <Paginated items={reminders} resetKey={'historique'}>
              {(rows) => (
                <div className="table-card">
                  <table className="data-table">
                    <thead><tr>{['Membre', 'Date', 'Montant dû'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
                    <tbody>{rows.map((r) => {
                      const m = data.members.find((x) => x.id === r.memberId);
                      return <tr key={r.id}><td>{m?.firstName} {m?.lastName}</td><td>{date(r.date)}</td><td className="font-mono font-bold !text-ink">{money(r.amount)}</td></tr>;
                    })}</tbody>
                  </table>
                </div>
              )}
            </Paginated>
            {canWrite && <Button variant="outline" onClick={async () => { if (window.confirm('Vider l’historique ?')) { await services.reminders.clear(); reload(); } }}>Vider l’historique</Button>}
          </>
        )
      ) : shown.length === 0 ? <StateView title="Aucun retard." /> : (
        <Paginated items={shown} resetKey={tab}>
          {(rows) => (
            <div>
              <MobileList items={rows.map(({ member, registration, months, amount }) => {
      const phone = tab === 'Tuteurs' ? member.guardianPhone : member.phone;
      const items = [registration ? 'Inscription' : '', ...months.map((m) => monthNames[m - 1])].filter(Boolean).join(' + ');
      const last = reminders.find((r) => r.memberId === member.id);
      const message = `Bonjour, rappel du club Vovinam UGB pour ${member.firstName} ${member.lastName} : ${items}, soit ${money(amount)}.`;
      return {
        key: member.id, title: `${member.firstName} ${member.lastName}`, aside: <strong className="whitespace-nowrap font-mono text-sm">{money(amount)}</strong>,
        lines: [items, <span className="flex items-center gap-2">Dernière relance : {last ? <Badge tone="neutral">{date(last.date)}</Badge> : 'jamais'}</span>],
        actions: canWrite && phone && <a className="grow rounded-md border border-line-strong/70 py-2.5 text-center text-sm font-semibold" href={whatsappLink(phone, message)} target="_blank" rel="noopener noreferrer"
          onClick={async () => { await services.reminders.record({ memberId: member.id, seasonId: season.id, amount, date: today() }); reload(); }}>Relancer sur WhatsApp</a>,
      };
    })} />
              <div className="table-card max-sm:hidden">
                <div className="overflow-x-auto">
                  <table className="data-table">
                    <thead><tr>{['Membre', 'Impayés', 'Montant dû', 'Dernière relance', 'Action'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
                    <tbody>{rows.map(({ member, registration, months, amount }) => {
                      const phone = tab === 'Tuteurs' ? member.guardianPhone : member.phone;
                      const items = [registration ? 'Inscription' : '', ...months.map((m) => monthNames[m - 1])].filter(Boolean).join(' + ');
                      const last = reminders.find((r) => r.memberId === member.id);
                      const message = `Bonjour, rappel du club Vovinam UGB pour ${member.firstName} ${member.lastName} : ${items}, soit ${money(amount)}.`;
                      return (
                        <tr key={member.id}>
                          <td>{member.firstName} {member.lastName}<span className="block text-xs font-normal text-ink-muted">{member.guardianPhone ? `Tuteur : ${member.guardianPhone}` : 'Pas de numéro de tuteur'}</span></td>
                          <td>{items}</td><td className="font-mono font-bold !text-ink">{money(amount)}</td>
                          <td>{last ? <Badge tone="neutral">{date(last.date)}</Badge> : 'Jamais'}</td>
                          <td>{canWrite && phone && (
                            <a className="inline-flex h-10 items-center rounded-md border border-line-strong/70 px-4 text-sm font-semibold text-ink hover:bg-sunken" href={whatsappLink(phone, message)} target="_blank" rel="noopener noreferrer"
                              onClick={async () => { await services.reminders.record({ memberId: member.id, seasonId: season.id, amount, date: today() }); reload(); }}>Relancer sur WhatsApp</a>
                          )}</td>
                        </tr>
                      );
                    })}</tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </Paginated>
      )}
    </div>
  );
}
