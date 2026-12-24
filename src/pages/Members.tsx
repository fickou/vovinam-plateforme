import { useState, type FormEvent } from 'react';
import { access } from '../auth/permissions';
import { Alert, inputClass, Label, Modal } from '../components/Modal';
import { Badge, Button, Card, StateView } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { services } from '../services';
import type { NewMember } from '../services/club.types';
import type { Member, Role } from '../types';
import { date } from './format';

const statusLabels: Record<Member['status'], string> = { active: 'Actif', new: 'Nouveau', suspended: 'Suspendu', former: 'Ancien' };
const fetchMembers = () => services.members.list();

export function Members({ role }: { role: Role }) {
  const { data, error, reload } = useLoad(fetchMembers);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [editing, setEditing] = useState<Member | 'new' | null>(null);
  const [failure, setFailure] = useState('');
  const canWrite = access(role, 'club') === 'write';

  if (error) return <StateView title={error} action={<Button onClick={reload}>Réessayer</Button>} />;
  if (!data) return <StateView title="Chargement…" />;
  const q = query.trim().toLowerCase();
  const shown = data.filter((m) => (!status || m.status === status)
    && (`${m.firstName} ${m.lastName}`.toLowerCase().includes(q) || m.phone.includes(q)));
  const current = editing && editing !== 'new' ? editing : null;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const text = (k: string) => String(form.get(k) ?? '').trim();
    const member: NewMember = {
      firstName: text('firstName'), lastName: text('lastName'), phone: text('phone'), guardianPhone: text('guardianPhone'),
      email: text('email'), birthDate: text('birthDate'), grade: text('grade'), joinedOn: text('joinedOn'), status: text('status') as Member['status'],
    };
    if (!member.firstName || !member.lastName) return setFailure('Le prénom et le nom sont obligatoires.');
    await services.members.save(member, current?.id);
    setEditing(null);
    reload();
  }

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
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Membres</h1>
        <div className="flex gap-2 print:hidden">
          <Button variant="outline" onClick={() => window.print()}>Imprimer</Button>
          {canWrite && <Button onClick={() => { setFailure(''); setEditing('new'); }}>Ajouter un membre</Button>}
        </div>
      </div>
      {!canWrite && <p className="text-sm text-ink-soft">Consultation seule : la gestion des membres est réservée aux administrateurs.</p>}
      <p className="text-sm">{data.length} membres · {data.filter((m) => m.status === 'active').length} actifs · {data.filter((m) => m.status === 'new').length} nouveaux</p>
      <div className="flex flex-wrap gap-2 print:hidden">
        <input className="rounded-md border border-line px-3 py-2 text-sm" placeholder="Rechercher par nom ou téléphone…" aria-label="Rechercher" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select className="rounded-md border border-line px-3 py-2 text-sm" aria-label="Statut" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Tous les statuts</option>
          {Object.entries(statusLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      {!editing && <Alert text={failure} />}
      {data.length === 0 ? <StateView title="Aucun membre pour le moment." /> : shown.length === 0 ? <StateView title="Aucun résultat." /> : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full whitespace-nowrap text-left text-sm">
              <thead><tr className="text-ink-muted">{['Nom complet', 'Téléphone', 'Tél. tuteur', 'Grade', 'Statut', 'Adhésion'].map((h) => <th key={h} className="p-2">{h}</th>)}{canWrite && <th className="p-2 print:hidden">Actions</th>}</tr></thead>
              <tbody>
                {shown.map((m) => (
                  <tr key={m.id} className="border-t border-line">
                    <td className="p-2 font-semibold">{m.firstName} {m.lastName}</td>
                    <td className="p-2">{m.phone || '—'}</td><td className="p-2">{m.guardianPhone || '—'}</td><td className="p-2">{m.grade || '—'}</td>
                    <td className="p-2"><Badge tone={m.status === 'active' ? 'success' : m.status === 'suspended' ? 'danger' : 'pending'}>{statusLabels[m.status]}</Badge></td>
                    <td className="p-2">{date(m.joinedOn)}</td>
                    {canWrite && (
                      <td className="space-x-3 p-2 print:hidden">
                        <button type="button" className="underline" onClick={() => { setFailure(''); setEditing(m); }}>Modifier</button>
                        <button type="button" className="text-danger underline" onClick={() => remove(m)}>Supprimer</button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      {editing && (
        <Modal title={current ? 'Modifier le membre' : 'Nouveau membre'} onClose={() => { setEditing(null); setFailure(''); }}>
          <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
            {field('firstName', 'Prénom *')}{field('lastName', 'Nom *')}
            {field('phone', 'Téléphone', 'tel')}{field('guardianPhone', 'Téléphone du tuteur', 'tel')}
            {field('email', 'Email', 'email')}{field('birthDate', 'Date de naissance', 'date')}
            {field('grade', 'Grade / ceinture')}
            <Label text="Statut *">
              <select className={inputClass} name="status" defaultValue={current?.status ?? 'active'}>
                {Object.entries(statusLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Label>
            {field('joinedOn', 'Date d’adhésion', 'date')}
            <div className="space-y-2 sm:col-span-2"><Alert text={failure} /><Button type="submit">Enregistrer</Button></div>
          </form>
        </Modal>
      )}
    </div>
  );
}
