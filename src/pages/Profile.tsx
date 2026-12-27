import { useEffect, useState, type FormEvent } from 'react';
import { roleLabels } from '../auth/roles';
import { Alert, inputClass, Label } from '../components/Modal';
import { Badge, Button, Card, PageHeader, StateView } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { services } from '../services';
import type { Profile as Data } from '../services/club.types';
import type { Role } from '../types';
import { readImage } from './readImage';

const fetchProfile = () => services.me.profile();

export function Profile({ role }: { role: Role }) {
  const { data, error, reload } = useLoad(fetchProfile, false);
  const [form, setForm] = useState<Data | null>(null);
  const [saved, setSaved] = useState(false);
  const [failure, setFailure] = useState('');
  useEffect(() => setForm(data), [data]);

  if (error) return <StateView title={error} action={<Button onClick={reload}>Réessayer</Button>} />;
  if (!form) return <StateView title="Chargement…" />;
  const set = (patch: Partial<Data>) => { setSaved(false); setForm((f) => f && { ...f, ...patch }); };
  const field = (key: 'firstName' | 'lastName' | 'phone' | 'birthDate', label: string, type = 'text') => (
    <Label text={label}><input className={inputClass} type={type} value={form[key]} required={key === 'firstName' || key === 'lastName'} onChange={(e) => set({ [key]: e.target.value })} /></Label>
  );

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    await services.me.saveProfile(form);
    setSaved(true);
  }

  const initials = `${form.firstName[0] ?? ''}${form.lastName[0] ?? ''}`.toUpperCase();
  return (
    <div className="space-y-5">
      <PageHeader title="Mon Profil" subtitle="Vos informations personnelles." />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)]">
        <Card className="flex flex-col items-center gap-3 text-center">
          {form.photo ? <img src={form.photo} alt="Photo de profil" className="h-24 w-24 rounded-full object-cover" />
            : <span className="flex h-24 w-24 items-center justify-center rounded-full bg-secondary-subtle text-3xl font-bold text-secondary">{initials}</span>}
          <label className="cursor-pointer rounded-md border border-line-strong/70 px-4 py-2 text-sm font-semibold focus-within:ring-2">
            Changer la photo
            <input className="sr-only" type="file" accept="image/png,image/jpeg" onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              try { set({ photo: await readImage(file) }); setFailure(''); } catch (err) { setFailure((err as Error).message); }
            }} />
          </label>
          <p className="text-xs text-ink-muted">Image JPG ou PNG, 2 Mo maximum.</p>
          <dl className="mt-2 w-full text-sm">
            <div className="flex justify-between gap-2 border-b border-line py-2"><dt className="text-ink-soft">Email</dt><dd className="break-all">{form.email}</dd></div>
            <div className="flex justify-between gap-2 border-b border-line py-2"><dt className="text-ink-soft">Rôle</dt><dd><Badge tone="neutral">{roleLabels[role]}</Badge></dd></div>
          </dl>
        </Card>
        <Card>
          <form onSubmit={submit} className="space-y-4">
            <h2 className="font-semibold">Informations personnelles</h2>
            <div className="grid gap-4 sm:grid-cols-2">{field('firstName', 'Prénom')}{field('lastName', 'Nom')}{field('phone', 'Téléphone', 'tel')}{field('birthDate', 'Date de naissance', 'date')}</div>
            <Alert text={failure} />
            {saved && <p role="status" className="rounded-md bg-success-subtle p-3 text-sm text-success">Profil mis à jour.</p>}
            <div className="flex justify-end"><Button type="submit">Enregistrer</Button></div>
          </form>
        </Card>
      </div>
    </div>
  );
}
