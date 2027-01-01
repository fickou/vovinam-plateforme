import { useState } from 'react';
import { access } from '../auth/permissions';
import { MobileList } from '../components/MobileList';
import { Paginated } from '../components/Paginated';
import { Tabs } from '../components/Tabs';
import { Badge, Button, PageHeader, Stat, StateView } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { services } from '../services';
import { due, message, recipients, type Recipient } from '../services/reminderMessages';
import { lateMembers } from '../services/rules';
import type { Role } from '../types';
import { date, money, today, whatsappLink } from './format';

const fetchAll = async () => {
  const [payments, members, seasons, reminders, settings] = await Promise.all([
    services.payments.list(), services.members.list(), services.seasons.list(), services.reminders.list(), services.settings.get()]);
  return { payments, members, reminders, season: seasons.find((s) => s.active), wave: settings.waveNumber ? `${settings.waveNumber}, au nom de ${settings.waveHolder}` : '' };
};
const tabs = ['En retard', 'Tuteurs', 'Historique'] as const;

export function Reminders({ role }: { role: Role }) {
  const { data, error, reload } = useLoad(fetchAll);
  const [tab, setTab] = useState<(typeof tabs)[number]>('En retard');
  const canWrite = access(role, 'finance') === 'write';

  if (error) return <StateView title={error} action={<Button onClick={reload}>Réessayer</Button>} />;
  if (!data) return <StateView title="Chargement…" />;
  const { season, reminders, wave } = data;
  if (!season) return <StateView title="Aucune saison active." />;
  const late = lateMembers(data.members, season, data.payments, today());
  const all = recipients(late);
  const shown = tab === 'Tuteurs' ? all.filter((r) => r.guardian) : all;

  const title = (r: Recipient) => (r.guardian ? r.name || 'Tuteur' : r.name);
  const last = (r: Recipient) => reminders.find((x) => r.children.some((c) => c.member.id === x.memberId));
  const details = (r: Recipient) => r.children.map((c) => (
    <span key={c.member.id} className="block">{r.guardian && <strong>{c.member.firstName} : </strong>}{due(c)}</span>
  ));
  const send = (r: Recipient, className: string) => canWrite && (r.phone ? (
    <a className={className} target="_blank" rel="noopener noreferrer" href={whatsappLink(r.phone, message(r, { hour: new Date().getHours(), wave }))}
      onClick={async () => {
        // un message, mais une trace par enfant
        for (const c of r.children) await services.reminders.record({ memberId: c.member.id, seasonId: season.id, amount: c.amount, date: today() });
        reload();
      }}>Relancer sur WhatsApp</a>
  ) : <span className="text-xs text-ink-muted">Pas de numéro</span>);
  const button = 'inline-flex items-center justify-center rounded-md border border-line-strong/70 px-4 py-2.5 text-sm font-semibold text-ink hover:bg-sunken';

  return (
    <div className="space-y-5">
      <PageHeader title="Relances" subtitle="Un mois est réclamé à partir du 20. Un seul message par tuteur." />
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <Stat label="Membres en retard" value={late.length} />
        <Stat label="Montant dû" value={money(late.reduce((s, l) => s + l.amount, 0))} />
        <Stat label="Messages à envoyer" value={all.filter((r) => r.phone).length} />
      </div>
      <Tabs value={tab} onChange={setTab} items={tabs.map((t) => ({ id: t, label: t }))} />
      {tab === 'Historique' ? (
        reminders.length === 0 ? <StateView title="Aucune relance enregistrée." /> : (
          <>
            <Paginated items={reminders} resetKey="historique">{(rows) => (
              <div className="table-card">
                <table className="data-table">
                  <thead><tr>{['Membre', 'Date', 'Montant dû'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
                  <tbody>{rows.map((x) => {
                    const m = data.members.find((y) => y.id === x.memberId);
                    return <tr key={x.id}><td>{m?.firstName} {m?.lastName}</td><td>{date(x.date)}</td><td className="font-mono font-bold !text-ink">{money(x.amount)}</td></tr>;
                  })}</tbody>
                </table>
              </div>
            )}</Paginated>
            {canWrite && <Button variant="outline" onClick={async () => { if (window.confirm('Vider l’historique ?')) { await services.reminders.clear(); reload(); } }}>Vider l’historique</Button>}
          </>
        )
      ) : shown.length === 0 ? <StateView title="Aucun retard." /> : (
        <Paginated items={shown} resetKey={tab}>{(rows) => (
          <div>
            <MobileList items={rows.map((r) => ({
              key: r.key, title: title(r), aside: <strong className="whitespace-nowrap font-mono text-sm">{money(r.total)}</strong>,
              lines: [details(r), <span className="flex items-center gap-2">Dernière relance : {last(r) ? <Badge tone="neutral">{date(last(r)!.date)}</Badge> : 'jamais'}</span>],
              actions: send(r, `grow ${button}`),
            }))} />
            <div className="table-card max-sm:hidden">
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead><tr>{['Destinataire', 'Impayés', 'Montant dû', 'Dernière relance', 'Action'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
                  <tbody>{rows.map((r) => (
                    <tr key={r.key}>
                      <td>{title(r)}<span className="block text-xs font-normal text-ink-muted">{r.guardian ? `Tuteur · ${r.phone}` : r.phone}</span></td>
                      <td>{details(r)}</td>
                      <td className="font-mono font-bold !text-ink">{money(r.total)}</td>
                      <td>{last(r) ? <Badge tone="neutral">{date(last(r)!.date)}</Badge> : 'Jamais'}</td>
                      <td>{send(r, button)}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            </div>
          </div>
        )}</Paginated>
      )}
    </div>
  );
}
