import { Paginated } from '../components/Paginated';
import { Trash2 } from 'lucide-react';
import { MobileList } from '../components/MobileList';
import { useState, type FormEvent } from 'react';
import { assignableRoles, roleLabels } from '../auth/roles';
import { Tabs } from '../components/Tabs';
import { Alert, inputClass, Label, Modal, ModalFooter } from '../components/Modal';
import { Badge, Button, PageHeader, StateView } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { services } from '../services';
import type { Account, PendingRequest } from '../services/admin.types';
import type { Role, User } from '../types';
import { date } from './format';

const fetchAll = async () => {
  const [accounts, requests] = await Promise.all([services.users.accounts(), services.users.requests()]);
  return { accounts, requests };
};

export function Users({ user }: { user: User }) {
  const { data, error, reload } = useLoad(fetchAll);
  const [tab, setTab] = useState<'accounts' | 'requests'>('accounts');
  const [editing, setEditing] = useState<Account | 'new' | null>(null);
  const [failure, setFailure] = useState('');
  const [notice, setNotice] = useState('');
  const roles = assignableRoles(user.role);

  if (error) return <StateView title={error} action={<Button onClick={reload}>Réessayer</Button>} />;
  if (!data) return <StateView title="Chargement…" />;
  const current = editing && editing !== 'new' ? editing : null;

  async function approve(id: string) {
    let warning: string | undefined;
    await run(async () => { warning = await services.users.approve(id); }, 'Demande approuvée.');
    if (warning) setNotice(`Demande approuvée. ${warning}`);
  }

  async function run(action: () => Promise<void>, message = '') {
    try {
      await action();
      setFailure('');
      setNotice(message);
      setEditing(null);
      reload();
    } catch (err) {
      setNotice('');
      setFailure((err as { message: string }).message);
    }
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const role = String(f.get('role')) as Role;
    if (current) return run(() => services.users.changeRole(current.id, role), 'Rôle modifié.');
    run(() => services.users.create({ firstName: String(f.get('firstName')).trim(), lastName: String(f.get('lastName')).trim(), email: String(f.get('email')).trim(), role }), 'Invitation envoyée (simulée).');
  }

  const tone = (role: Role) => (role === 'super_admin' ? 'pending' : role === 'admin' ? 'info' : 'neutral');

  return (
    <div className="space-y-5">
      <PageHeader title="Utilisateurs" subtitle="Comptes actifs, rôles et demandes d’accès.">
        <Button onClick={() => { setFailure(''); setEditing('new'); }}>Créer un utilisateur</Button>
      </PageHeader>
      <Tabs value={tab} onChange={setTab} items={[{ id: 'accounts', label: `Comptes actifs (${data.accounts.length})` }, { id: 'requests', label: `Demandes (${data.requests.length} en attente)` }]} />
      {!editing && <Alert text={failure} />}
      {notice && <p role="status" className="rounded-md bg-success-subtle p-3 text-sm text-success">{notice}</p>}
      {tab === 'requests' && data.requests.length === 0 ? <StateView title="Aucune demande en attente." /> : (
        <Paginated items={(tab === 'accounts' ? data.accounts : data.requests) as (Account | PendingRequest)[]} resetKey={tab}>
          {(rows) => (
            <div>
              <MobileList items={tab === 'accounts' ? (rows as Account[]).map((a) => ({
      key: a.id, title: <span className="flex flex-wrap items-center gap-2">{a.firstName} {a.lastName}{a.id === user.id && <Badge tone="success">Vous</Badge>}</span>,
      aside: <Badge tone={tone(a.role)}>{roleLabels[a.role]}</Badge>,
      lines: a.id === user.id ? [a.email, 'Votre compte : le rôle ne peut pas être modifié ici.'] : [a.email],
      actions: a.id !== user.id && roles.includes(a.role) && <>
        {a.activated === false && <Button variant="outline" className="grow" onClick={() => run(() => services.users.resendInvite(a.id), 'Nouveau lien envoyé.')}>Renvoyer le lien</Button>}
    <Button variant="outline" className="grow" onClick={() => { setFailure(''); setEditing(a); }}>Modifier le rôle</Button>
        {a.role !== 'member' && <button type="button" aria-label="Révoquer le rôle" onClick={() => { if (window.confirm(`${a.firstName} ${a.lastName} perdra son rôle « ${roleLabels[a.role]} ». Révoquer ?`)) run(() => services.users.changeRole(a.id, 'member'), 'Rôle révoqué.'); }}><Trash2 size={20} /></button>}
      </>,
    })) : (rows as PendingRequest[]).map((r) => ({
      key: r.id, title: `${r.firstName} ${r.lastName}`, lines: [r.email, r.phone || '—'],
      actions: <>
        <Button className="grow" onClick={() => approve(r.id)}>Approuver</Button>
        <Button variant="outline" className="grow" onClick={() => { if (window.confirm('Refuser cette demande ?')) run(() => services.users.reject(r.id), 'Demande refusée.'); }}>Refuser</Button>
      </>,
    }))} />
              <div className="table-card max-sm:hidden">
                <div className="overflow-x-auto">
                  {tab === 'accounts' ? (
                    <table className="data-table">
                      <thead><tr>{['Nom', 'Email', 'Rôle', 'Créé le', 'Actions'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
                      <tbody>{(rows as Account[]).map((a) => (
                        <tr key={a.id}>
                          <td><span className="flex items-center gap-2">{a.firstName} {a.lastName}{a.id === user.id && <Badge tone="success">Vous</Badge>}</span></td>
                          <td>{a.email}{a.activated === false && <span className="block text-xs text-pending">Non activé</span>}</td><td><Badge tone={tone(a.role)}>{roleLabels[a.role]}</Badge></td><td>{date(a.createdAt)}</td>
                          <td className="text-right">
                            {a.id === user.id ? <span className="text-xs text-ink-muted">Votre compte</span> : roles.includes(a.role) && (
                              <span className="inline-flex gap-2">
                                {a.activated === false && <Button variant="outline" onClick={() => run(() => services.users.resendInvite(a.id), 'Nouveau lien envoyé.')}>Renvoyer le lien</Button>}
                          <Button variant="outline" onClick={() => { setFailure(''); setEditing(a); }}>Modifier le rôle</Button>
                                {a.role !== 'member' && <Button variant="outline" onClick={() => { if (window.confirm(`${a.firstName} ${a.lastName} perdra son rôle « ${roleLabels[a.role]} ». Révoquer ?`)) run(() => services.users.changeRole(a.id, 'member'), 'Rôle révoqué.'); }}>Révoquer</Button>}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}</tbody>
                    </table>
                  ) : (
                    <table className="data-table">
                      <thead><tr>{['Nom', 'Email', 'Téléphone', 'Actions'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
                      <tbody>{(rows as PendingRequest[]).map((r) => (
                        <tr key={r.id}>
                          <td>{r.firstName} {r.lastName}</td><td>{r.email}</td><td>{r.phone || '—'}</td>
                          <td className="text-right"><span className="inline-flex gap-2">
                            <Button onClick={() => approve(r.id)}>Approuver</Button>
                            <Button variant="outline" onClick={() => { if (window.confirm('Refuser cette demande ?')) run(() => services.users.reject(r.id), 'Demande refusée.'); }}>Refuser</Button>
                          </span></td>
                        </tr>
                      ))}</tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          )}
        </Paginated>
      )}
      {editing && (
        <Modal title={current ? 'Modifier le rôle' : 'Créer un utilisateur'} onClose={() => setEditing(null)}>
          <form onSubmit={submit} className="space-y-3">
            {current ? <p className="text-sm">{current.firstName} {current.lastName} · {current.email}</p> : (
              <>
                <Label text="Prénom *"><input className={inputClass} name="firstName" required /></Label>
                <Label text="Nom *"><input className={inputClass} name="lastName" required /></Label>
                <Label text="Email *"><input className={inputClass} name="email" type="email" required /></Label>
                <p className="text-sm text-ink-soft">La personne recevra une invitation pour définir son mot de passe.</p>
              </>
            )}
            <Label text="Rôle *"><select className={inputClass} name="role" defaultValue={current?.role ?? 'member'}>{roles.map((r) => <option key={r} value={r}>{roleLabels[r]}</option>)}</select></Label>
            <Alert text={failure} />
            <ModalFooter><Button variant="outline" onClick={() => setEditing(null)}>Annuler</Button><Button type="submit">{current ? 'Enregistrer' : 'Créer et inviter'}</Button></ModalFooter>
          </form>
        </Modal>
      )}
    </div>
  );
}
