import { useState, type FormEvent } from 'react';
import { access } from '../auth/permissions';
import { Alert, inputClass, Label, Modal } from '../components/Modal';
import { Badge, Button, Card, StateView } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { services } from '../services';
import type { Role } from '../types';
import { date, money } from './format';

const fetchSeasons = () => services.seasons.list();

export function Seasons({ role }: { role: Role }) {
  const { data, error, reload } = useLoad(fetchSeasons);
  const [open, setOpen] = useState(false);
  const [failure, setFailure] = useState('');
  const canWrite = access(role, 'club') === 'write';

  if (error) return <StateView title={error} action={<Button onClick={reload}>Réessayer</Button>} />;
  if (!data) return <StateView title="Chargement…" />;

  async function run(action: () => Promise<void>) {
    try {
      await action();
      setFailure('');
      setOpen(false);
      reload();
    } catch (err) {
      setFailure((err as { message: string }).message);
    }
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const season = {
      name: String(f.get('name')).trim(), start: String(f.get('start')), end: String(f.get('end')),
      registrationFee: Number(f.get('registrationFee')), monthlyFee: Number(f.get('monthlyFee')),
      annualTotal: Number(f.get('annualTotal')), active: f.get('active') === 'on',
    };
    if (season.end <= season.start) return setFailure('La date de fin doit suivre la date de début.');
    run(() => services.seasons.create(season));
  }

  const field = (name: string, label: string, type: string, value?: number) => (
    <Label text={label}><input className={inputClass} name={name} type={type} defaultValue={value} min={type === 'number' ? 0 : undefined} step={type === 'number' ? 1 : undefined} required /></Label>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Saisons</h1>
        {canWrite && <Button onClick={() => { setFailure(''); setOpen(true); }}>Nouvelle saison</Button>}
      </div>
      <p className="text-sm text-ink-soft">Une seule saison est active à la fois.{!canWrite && ' Consultation seule.'}</p>
      {!open && <Alert text={failure} />}
      {data.length === 0 && <StateView title="Aucune saison." />}
      {data.map((s) => (
        <Card key={s.id}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold">{s.name} <Badge tone={s.active ? 'success' : 'info'}>{s.active ? 'Active' : 'Inactive'}</Badge></p>
              <p className="text-sm text-ink-soft">{date(s.start)} → {date(s.end)} · Inscription {money(s.registrationFee)} · Mensualité {money(s.monthlyFee)} · Total {money(s.annualTotal)}</p>
            </div>
            {canWrite && !s.active && (
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => run(() => services.seasons.activate(s.id))}>Activer</Button>
                <Button variant="outline" onClick={() => { if (window.confirm(`Supprimer la saison ${s.name} ?`)) run(() => services.seasons.remove(s.id)); }}>Supprimer</Button>
              </div>
            )}
          </div>
        </Card>
      ))}
      {open && (
        <Modal title="Nouvelle saison" onClose={() => { setOpen(false); setFailure(''); }}>
          <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
            <Label text="Nom de la saison *"><input className={inputClass} name="name" pattern="\d{4}-\d{4}" placeholder="2027-2028" required /></Label>
            {field('start', 'Date de début *', 'date')}{field('end', 'Date de fin *', 'date')}
            {field('registrationFee', 'Frais d’inscription *', 'number', 2000)}{field('monthlyFee', 'Mensualité *', 'number', 1000)}
            {field('annualTotal', 'Total annuel *', 'number', 10000)}
            <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="active" /> Définir comme saison active</label>
            <div className="space-y-2 sm:col-span-2"><Alert text={failure} /><Button type="submit">Enregistrer</Button></div>
          </form>
        </Modal>
      )}
    </div>
  );
}
