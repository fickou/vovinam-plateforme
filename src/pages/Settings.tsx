import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Alert, inputClass, Label } from '../components/Modal';
import { Button, Card, StateView } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { services } from '../services';
import type { Settings as Data } from '../services/admin.types';
import { readImage } from './readImage';

const fetchSettings = () => services.settings.get();

export function Settings() {
  const { data, error, reload } = useLoad(fetchSettings);
  const [form, setForm] = useState<Data | null>(null);
  const [saved, setSaved] = useState(false);
  const [failure, setFailure] = useState('');
  useEffect(() => setForm(data), [data]);
  if (error) return <StateView title={error} action={<Button onClick={reload}>Réessayer</Button>} />;
  if (!form) return <StateView title="Chargement…" />;
  const set = (patch: Partial<Data>) => { setSaved(false); setForm((f) => f && { ...f, ...patch }); };
  const field = (key: keyof Data, label: string, type = 'text') => (
    <Label text={label}><input className={inputClass} type={type} value={form[key]} required onChange={(e) => set({ [key]: e.target.value })} /></Label>
  );
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    await services.settings.save(form);
    setSaved(true);
  }
  return (
    <form onSubmit={submit} className="max-w-xl space-y-4">
      <h1 className="text-3xl font-bold">Paramètres</h1>
      <Card><div className="space-y-3"><h2 className="font-semibold">Informations du club</h2>
        {field('clubName', 'Nom du club')}{field('currency', 'Devise')}{field('email', 'Email de contact', 'email')}{field('phone', 'Téléphone', 'tel')}
      </div></Card>
      <Card><div className="space-y-3"><h2 className="font-semibold">Paiement Wave</h2>
        {field('waveHolder', 'Titulaire du compte')}{field('waveNumber', 'Numéro Wave', 'tel')}
        <Label text="QR code Wave du club"><input className={inputClass} type="file" accept="image/png,image/jpeg" onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          try { set({ waveQr: await readImage(file) }); setFailure(''); } catch (err) { setFailure((err as Error).message); }
        }} /></Label>
        {form.waveQr && <img src={form.waveQr} alt="QR code Wave" className="h-32 w-32 object-contain" />}
      </div></Card>
      <p className="text-sm">La gestion des accès se fait dans la page <Link className="underline" to="/app/utilisateurs">Utilisateurs</Link>.</p>
      <Alert text={failure} />
      <Button type="submit">Enregistrer</Button>
      {saved && <p role="status" className="rounded-md bg-success-subtle p-3 text-sm text-success">Paramètres enregistrés.</p>}
    </form>
  );
}
