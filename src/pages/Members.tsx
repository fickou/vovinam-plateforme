import { Paginated } from '../components/Paginated';
import { useState, type FormEvent } from 'react';
import { access } from '../auth/permissions';
import { Alert, inputClass, Label, Modal, ModalFooter } from '../components/Modal';
import { MemberFile } from '../components/MemberFile';
import { RowMenu } from '../components/RowMenu';
import { Badge, Button, PageHeader, StateView } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { services } from '../services';
import type { NewMember } from '../services/club.types';
import type { Member, Role } from '../types';
import { date, whatsappLink } from './format';

const statusLabels: Record<Member['status'], string> = { active: 'Actif', new: 'Nouveau', suspended: 'Suspendu', former: 'Ancien' };
const accountLabels = { active: 'Activé', invited: 'Invité', none: 'Sans compte' };
const accountState = (m: Member): keyof typeof accountLabels => (m.activated ? 'active' : m.userId ? 'invited' : 'none');
const fetchMembers = () => services.members.list();

export function Members({ role }: { role: Role }) {
  const { data, error, reload } = useLoad(fetchMembers);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [editing, setEditing] = useState<Member | 'new' | null>(null);
  const [failure, setFailure] = useState('');
  const canWrite = access(role, 'club') === 'write';
  const canInvite = access(role, 'roles') === 'write';
  const [notice, setNotice] = useState('');
  const [opened, setOpened] = useState<Member | null>(null);
  const [accountFilter, setAccountFilter] = useState('');
  const [sending, setSending] = useState(false);

  if (error) return <StateView title={error} action={<Button onClick={reload}>Réessayer</Button>} />;
  if (!data) return <StateView title="Chargement…" />;
  const q = query.trim().toLowerCase();
  const shown = data.filter((m) => (!status || m.status === status)
    && (!accountFilter || accountState(m) === accountFilter)
    && (`${m.firstName} ${m.lastName}`.toLowerCase().includes(q) || m.phone.includes(q)));
  const current = editing && editing !== 'new' ? editing : null;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const text = (k: string) => String(form.get(k) ?? '').trim();
    const member: NewMember = {
      firstName: text('firstName'), lastName: text('lastName'), phone: text('phone'), guardianPhone: text('guardianPhone'), guardianName: text('guardianName'),
      email: text('email'), birthDate: text('birthDate'), grade: text('grade'), joinedOn: text('joinedOn'), status: text('status') as Member['status'],
    };
    if (!member.firstName || !member.lastName) return setFailure('Le prénom et le nom sont obligatoires.');
    await services.members.save(member, current?.id);
    setEditing(null);
    reload();
  }

  /** Envoie les invitations une par une ; s'arrête à la première erreur (limite d'envoi, adresse refusée). */
  async function invite(list: Member[]) {
    setSending(true);
    setFailure('');
    setNotice('');
    let sent = 0;
    try {
      for (const m of list) {
        await services.users.create({ firstName: m.firstName, lastName: m.lastName, email: m.email.trim().toLowerCase(), role: 'member' });
        sent += 1;
      }
    } catch (err) {
      const m = list[sent];
      setFailure(`${m.firstName} ${m.lastName} : ${(err as { message: string }).message}`);
    }
    setNotice(sent ? `${sent} invitation(s) envoyée(s).` : '');
    setSending(false);
    reload();
  }
  async function resend(m: Member) {
    if (!m.userId || !window.confirm(`Renvoyer le lien d’activation à ${m.firstName} ${m.lastName} ?`)) return;
    setFailure('');
    setNotice('');
    try {
      await services.users.resendInvite(m.userId);
      setNotice('Nouveau lien envoyé.');
    } catch (err) {
      setFailure((err as { message: string }).message);
    }
  }
  const actions = (m: Member) => [
    ...(canInvite && m.userId && !m.activated ? [{ label: 'Renvoyer le lien', onSelect: () => resend(m) }] : []),
    ...(canInvite && !m.userId && m.email ? [{ label: 'Envoyer l’invitation', onSelect: () => { if (window.confirm(`Envoyer l’invitation à ${m.email} ?`)) invite([m]); } }] : []),
    { label: 'Dossier et grades', onSelect: () => setOpened(m) },
    { label: 'Modifier', onSelect: () => { setFailure(''); setEditing(m); } },
    { label: 'Supprimer', danger: true, onSelect: () => remove(m) },
  ];

  async function remove(m: Member) {
    if (!window.confirm(`Supprimer ${m.firstName} ${m.lastName} ?`)) return;
    try {
      await services.members.remove(m.id);
      setFailure('');
      reload();
    } catch (err) {
      setFailure((err as { message: string }).message);
    }
  }

  const field = (name: keyof NewMember, label: string, type = 'text') => (
    <Label text={label}><input className={inputClass} name={name} type={type} defaultValue={current?.[name] ?? ''} /></Label>
  );

  return (
    <div className="space-y-5">
      <PageHeader title="Membres" subtitle="Fichier des pratiquants du club" add={canWrite ? { label: 'Ajouter un membre', onClick: () => { setFailure(''); setEditing('new'); } } : undefined}>
        <Button variant="outline" className="max-sm:!hidden" onClick={() => window.print()}>Imprimer</Button>
      </PageHeader>
      {!canWrite && <p className="rounded-md bg-secondary-subtle px-4 py-3 text-sm text-secondary">Consultation seule : la gestion des membres est réservée aux administrateurs.</p>}
      <div className="flex flex-wrap gap-2">
        <Badge tone="neutral">{data.length} membres</Badge>
        {([['active', 'success', 'actifs'], ['new', 'info', 'nouveaux'], ['suspended', 'pending', 'suspendus'], ['former', 'neutral', 'anciens']] as const).map(([key, tone, label]) =>
          <Badge key={key} tone={tone}>{data.filter((m) => m.status === key).length} {label}</Badge>)}
      </div>
      <div className="flex flex-wrap justify-between gap-3 print:hidden">
        <input className="field w-full sm:w-72" placeholder="Rechercher par nom ou téléphone…" aria-label="Rechercher" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select className="field" aria-label="Statut" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Tous les statuts</option>
          {Object.entries(statusLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        {canInvite && (
          <select className="field" aria-label="Compte" value={accountFilter} onChange={(e) => setAccountFilter(e.target.value)}>
            <option value="">Tous les comptes ({data.filter((m) => m.activated).length} activés)</option>
            {Object.entries(accountLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        )}
      </div>
      {!editing && <Alert text={failure} />}
      {notice && <p role="status" className="rounded-md bg-success-subtle p-3 text-sm text-success">{notice}</p>}
      {canInvite && (() => {
        const waiting = data.filter((m) => !m.userId && m.email && m.status !== 'former');
        const missing = data.filter((m) => !m.userId && !m.email && m.status !== 'former').length;
        if (waiting.length === 0 && missing === 0) return null;
        // 25 par envoi : Supabase limite le nombre d'e-mails par heure
        const batch = waiting.slice(0, 25);
        return (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-raised p-4 text-sm print:hidden">
            <p>{waiting.length} membre(s) à inviter · {missing} sans adresse e-mail</p>
            {batch.length > 0 && <Button variant="outline" disabled={sending}
              onClick={() => { if (window.confirm(`Envoyer ${batch.length} invitation(s) par e-mail ?`)) invite(batch); }}>
              {sending ? 'Envoi en cours…' : `Inviter ${batch.length} membre(s)`}
            </Button>}
          </div>
        );
      })()}
      {data.length === 0 ? <StateView title="Aucun membre pour le moment." /> : shown.length === 0 ? <StateView title="Aucun résultat." /> : (
        <Paginated items={shown} resetKey={`${query}|${status}|${accountFilter}`}>
          {(rows) => (
            <>
            <ul className="space-y-3 sm:hidden">
              {rows.map((m) => (
                <li key={m.id} className="space-y-2 rounded-lg border border-line bg-raised p-4">
                  <div className="flex items-center justify-between gap-2"><button type="button" className="text-left font-semibold" onClick={() => setOpened(m)}>{m.firstName} {m.lastName}</button>
                    <Badge tone={m.status === 'active' ? 'success' : m.status === 'new' ? 'info' : m.status === 'suspended' ? 'pending' : 'neutral'}>{statusLabels[m.status]}</Badge></div>
                  <p className="flex gap-4 text-xs text-ink-soft"><span className="font-mono">{m.phone || '—'}</span>Grade : {m.grade || '—'}</p>
              {canInvite && <p className="text-xs text-ink-muted">Compte : {accountLabels[accountState(m)]}</p>}
                  <div className="flex items-center justify-end gap-3">
                    {m.status === 'new' && m.phone && <a className="flex-1 rounded-md border border-line-strong/70 py-2 text-center text-sm font-semibold" target="_blank" rel="noopener noreferrer" href={whatsappLink(m.phone, `Bonjour ${m.firstName}, bienvenue au club Vovinam UGB.`)}>Envoyer un message WhatsApp</a>}
                    <RowMenu label={`Actions pour ${m.firstName} ${m.lastName}`} items={canWrite ? actions(m) : [{ label: 'Dossier et grades', onSelect: () => setOpened(m) }]} />
                  </div>
                </li>
              ))}
            </ul>
            <div className="table-card max-sm:hidden">
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead><tr>{['Nom complet', 'Téléphone', 'Tél. tuteur', 'Grade', 'Statut', 'Adhésion', ...(canInvite ? ['Compte'] : [])].map((h) => <th key={h}>{h}</th>)}<th className="text-right print:hidden">Actions</th></tr></thead>
                  <tbody>
                    {rows.map((m) => (
                      <tr key={m.id}>
                        <td><button type="button" className="font-semibold hover:underline" onClick={() => setOpened(m)}>{m.firstName} {m.lastName}</button></td>
                        <td>{m.phone || '—'}</td><td>{m.guardianPhone || '—'}</td>
                        <td>{m.grade ? <Badge tone="neutral">{m.grade}</Badge> : '—'}</td>
                        <td><Badge tone={m.status === 'active' ? 'success' : m.status === 'new' ? 'info' : m.status === 'suspended' ? 'pending' : 'neutral'}>{statusLabels[m.status]}</Badge></td>
                        <td>{date(m.joinedOn)}</td>
                    {canInvite && <td><Badge tone={m.activated ? 'success' : m.userId ? 'pending' : 'neutral'}>{accountLabels[accountState(m)]}</Badge></td>}
                        <td className="text-right print:hidden">
                          {m.status === 'new' && m.phone && <a className="mr-3 font-semibold text-ink" target="_blank" rel="noopener noreferrer" href={whatsappLink(m.phone, `Bonjour ${m.firstName}, bienvenue au club Vovinam UGB.`)}>WhatsApp</a>}
                          <RowMenu label={`Actions pour ${m.firstName} ${m.lastName}`} items={canWrite ? actions(m) : [{ label: 'Dossier et grades', onSelect: () => setOpened(m) }]} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="table-foot">{shown.length} membre(s)</p>
            </div>
            </>
          )}
        </Paginated>
      )}
      {opened && <MemberFile member={opened} role={role} onClose={() => { setOpened(null); reload(); }} />}
      {editing && (
        <Modal title={current ? 'Modifier le membre' : 'Nouveau membre'} subtitle="Les champs marqués d’un * sont obligatoires." onClose={() => { setEditing(null); setFailure(''); }}>
          <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
            {field('firstName', 'Prénom *')}{field('lastName', 'Nom *')}
            {field('phone', 'Téléphone', 'tel')}{field('guardianPhone', 'Téléphone du tuteur', 'tel')}{field('guardianName', 'Nom du tuteur (ex. Madame Diop)')}
            {field('email', 'Email', 'email')}{field('birthDate', 'Date de naissance', 'date')}
            {field('grade', 'Grade / ceinture')}
            <Label text="Statut *">
              <select className={inputClass} name="status" defaultValue={current?.status ?? 'active'}>
                {Object.entries(statusLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Label>
            {field('joinedOn', 'Date d’adhésion', 'date')}
            <div className="space-y-4 sm:col-span-2">
              <Alert text={failure} />
              <ModalFooter>
                <Button variant="outline" onClick={() => { setEditing(null); setFailure(''); }}>Annuler</Button>
                <Button type="submit">Enregistrer</Button>
              </ModalFooter>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
