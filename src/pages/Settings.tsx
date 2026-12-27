import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { FileBox } from '../components/FileBox';
import { inputClass, Label } from '../components/Modal';
import { Button, Card, PageHeader, StateView } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { services } from '../services';
import type { Settings as Data } from '../services/admin.types';

const fetchSettings = () => services.settings.get();

export function Settings() {
  const { data, error, reload } = useLoad(fetchSettings, false);
  const [form, setForm] = useState<Data | null>(null);
  const [saved, setSaved] = useState(false);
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
  const section = (title: string, hint: string) => <><h2 className="font-semibold">{title}</h2><p className="mb-4 mt-1 text-xs text-ink-muted">{hint}</p></>;
  return (
    <form onSubmit={submit} className="space-y-5">
      <PageHeader title="Paramètres" subtitle="Informations générales du club et coordonnées de paiement.">
        <Button type="submit">Enregistrer</Button>
      </PageHeader>
      {saved && <p role="status" className="rounded-md bg-success-subtle p-3 text-sm text-success">Paramètres enregistrés.</p>}
      <Card>
        {section('Informations du club', 'Utilisées dans les documents et sur la vitrine.')}
        <div className="grid gap-4 sm:grid-cols-2">{field('clubName', 'Nom du club')}{field('currency', 'Devise')}{field('email', 'Email de contact', 'email')}{field('phone', 'Téléphone', 'tel')}</div>
      </Card>
      <Card>
        {section('Paiement Wave', 'Une seule source pour l’espace pratiquant, le dialogue de paiement et les relances.')}
        <div className="grid gap-4 sm:grid-cols-2">{field('waveHolder', 'Titulaire du compte')}{field('waveNumber', 'Numéro Wave', 'tel')}</div>
        <div className="mt-4"><FileBox title="QR code Wave du club" hint="Image affichée aux pratiquants" button="Remplacer l’image" image={form.waveQr} onImage={(waveQr) => set({ waveQr })} /></div>
      </Card>
      <Card>
        {section('Rôles et comptes', 'La gestion des accès se fait dans la page Utilisateurs.')}
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <p className="text-ink-soft">Attribuer, modifier ou révoquer des rôles, approuver des demandes d’accès.</p>
          <Link to="/app/utilisateurs" className="rounded-md border border-line-strong/70 px-4 py-2 font-semibold">Ouvrir Utilisateurs</Link>
        </div>
      </Card>
    </form>
  );
}
