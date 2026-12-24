import { useEffect, useState, type FormEvent } from 'react';
import { Alert, inputClass, Label } from '../components/Modal';
import { Button, Card, StateView } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { services } from '../services';
import type { Profile as Data } from '../services/club.types';
import { readImage } from './readImage';

const fetchProfile = () => services.me.profile();
const roleLabels: Record<string, string> = { super_admin: 'Super administrateur', admin: 'Administrateur', treasurer: 'Trésorier', coach: 'Entraîneur', member: 'Pratiquant' };

export function Profile({ role }: { role: string }) {
  const { data, error, reload } = useLoad(fetchProfile);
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

  return (
    <div className="max-w-xl space-y-4">
      <h1 className="text-3xl font-bold">Mon Profil</h1>
      <Card>
        <div className="flex items-center gap-4">
          <img src={form.photo || '/logo.png'} alt="Photo de profil" className="h-20 w-20 rounded-full object-cover" />
          <Label text="Changer la photo (JPG ou PNG)">
            <input className={inputClass} type="file" accept="image/png,image/jpeg" onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              try { set({ photo: await readImage(file) }); setFailure(''); } catch (err) { setFailure((err as Error).message); }
            }} />
          </Label>
        </div>
        <p className="mt-3 text-sm text-ink-soft">{form.email} · {roleLabels[role]}</p>
      </Card>
      <form onSubmit={submit} className="space-y-3">
        {field('firstName', 'Prénom')}{field('lastName', 'Nom')}{field('phone', 'Téléphone', 'tel')}{field('birthDate', 'Date de naissance', 'date')}
        <Alert text={failure} />
        <Button type="submit">Enregistrer</Button>
        {saved && <p role="status" className="rounded-md bg-success-subtle p-3 text-sm text-success">Profil mis à jour.</p>}
      </form>
    </div>
  );
}
