import { useState, type FormEvent } from 'react';
import { assignableRoles, roleLabels } from '../auth/roles';
import { Alert, inputClass, Label, Modal } from '../components/Modal';
import { Button, Card, StateView } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { services } from '../services';
import type { Account } from '../services/admin.types';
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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Utilisateurs</h1>
        <Button onClick={() => { setFailure(''); setEditing('new'); }}>Créer un utilisateur</Button>
      </div>
      <div className="flex gap-2">
        <Button variant={tab === 'accounts' ? 'primary' : 'outline'} onClick={() => setTab('accounts')}>Comptes ({data.accounts.length})</Button>
        <Button variant={tab === 'requests' ? 'primary' : 'outline'} onClick={() => setTab('requests')}>Demandes ({data.requests.length} en attente)</Button>
      </div>
      {!editing && <Alert text={failure} />}
      {notice && <p role="status" className="rounded-md bg-success-subtle p-3 text-sm text-success">{notice}</p>}
      {tab === 'accounts' ? data.accounts.map((a) => (
        <Card key={a.id}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><p className="font-semibold">{a.firstName} {a.lastName}{a.id === user.id && ' (vous)'}</p><p className="text-sm text-ink-soft">{a.email} · {roleLabels[a.role]} · créé le {date(a.createdAt)}</p></div>
            {a.id !== user.id && roles.includes(a.role) && (
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => { setFailure(''); setEditing(a); }}>Modifier le rôle</Button>
                {a.role !== 'member' && <Button variant="outline" onClick={() => { if (window.confirm(`${a.firstName} ${a.lastName} perdra son rôle « ${roleLabels[a.role]} ». Révoquer ?`)) run(() => services.users.changeRole(a.id, 'member'), 'Rôle révoqué.'); }}>Révoquer</Button>}
              </div>
            )}
          </div>
        </Card>
      )) : (
        <>
          {data.requests.length === 0 && <StateView title="Aucune demande en attente." />}
          {data.requests.map((r) => (
            <Card key={r.id}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><p className="font-semibold">{r.firstName} {r.lastName}</p><p className="text-sm text-ink-soft">{r.email} · {r.phone || '—'}</p></div>
                <div className="flex gap-2">
                  <Button onClick={() => run(() => services.users.approve(r.id), 'Demande approuvée.')}>Approuver</Button>
                  <Button variant="outline" onClick={() => { if (window.confirm('Refuser cette demande ?')) run(() => services.users.reject(r.id), 'Demande refusée.'); }}>Refuser</Button>
                </div>
              </div>
            </Card>
          ))}
        </>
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
            <Button type="submit">{current ? 'Enregistrer' : 'Créer et inviter'}</Button>
          </form>
        </Modal>
      )}
    </div>
  );
}
