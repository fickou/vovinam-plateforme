import { MobileList } from '../components/MobileList';
import { useState, type FormEvent } from 'react';
import { access } from '../auth/permissions';
import { RowMenu } from '../components/RowMenu';
import { Alert, inputClass, Label, Modal, ModalFooter } from '../components/Modal';
import { Badge, Button, PageHeader, StateView } from '../components/ui';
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
    <div className="space-y-5">
      <PageHeader title="Saisons" subtitle="Périodes sportives et barèmes. Une seule saison est active à la fois." add={canWrite ? { label: 'Nouvelle saison', onClick: () => { setFailure(''); setOpen(true); } } : undefined} />
      {!canWrite && <p className="rounded-md bg-secondary-subtle px-4 py-3 text-sm text-secondary">Consultation seule.</p>}
      {!open && <Alert text={failure} />}
      {data.length === 0 ? <StateView title="Aucune saison." /> : (
        <div>
          <MobileList items={data.map((s) => ({
  key: s.id, title: s.name, aside: <Badge tone={s.active ? 'success' : 'neutral'}>{s.active ? 'Active' : 'Inactive'}</Badge>,
  lines: [`${date(s.start)} → ${date(s.end)}`, ...([['Inscription', s.registrationFee], ['Mensualité', s.monthlyFee], ['Total annuel', s.annualTotal]] as const)
    .map(([label, value]) => <span className="flex justify-between">{label}<strong className="font-mono text-sm text-ink">{money(value)}</strong></span>)],
  actions: canWrite && !s.active && <>
    <Button variant="outline" className="grow" onClick={() => run(() => services.seasons.activate(s.id))}>Activer cette saison</Button>
    <RowMenu label={`Actions pour ${s.name}`} items={[{ label: 'Supprimer', danger: true, onSelect: () => { if (window.confirm(`Supprimer la saison ${s.name} ?`)) run(() => services.seasons.remove(s.id)); } }]} />
  </>,
}))} />
          <div className="table-card max-sm:hidden">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead><tr>{['Saison', 'Période', 'Inscription', 'Mensualité', 'Total annuel', 'Statut'].map((h) => <th key={h}>{h}</th>)}<th className="text-right">{canWrite && 'Actions'}</th></tr></thead>
                <tbody>{data.map((s) => (
                  <tr key={s.id}>
                    <td>{s.name}</td><td>{date(s.start)} → {date(s.end)}</td>
                    {[s.registrationFee, s.monthlyFee, s.annualTotal].map((v, i) => <td key={i} className="font-mono font-bold !text-ink">{money(v)}</td>)}
                    <td><Badge tone={s.active ? 'success' : 'neutral'}>{s.active ? 'Active' : 'Inactive'}</Badge></td>
                    <td className="text-right">
                      {canWrite && !s.active && (
                        <span className="inline-flex items-center gap-2">
                          <Button variant="outline" onClick={() => run(() => services.seasons.activate(s.id))}>Activer</Button>
                          <RowMenu label={`Actions pour ${s.name}`} items={[{ label: 'Supprimer', danger: true, onSelect: () => { if (window.confirm(`Supprimer la saison ${s.name} ?`)) run(() => services.seasons.remove(s.id)); } }]} />
                        </span>
                      )}
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      {open && (
        <Modal title="Nouvelle saison" onClose={() => { setOpen(false); setFailure(''); }}>
          <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
            <Label text="Nom de la saison *"><input className={inputClass} name="name" pattern="\d{4}-\d{4}" placeholder="2027-2028" required /></Label>
            {field('start', 'Date de début *', 'date')}{field('end', 'Date de fin *', 'date')}
            {field('registrationFee', 'Frais d’inscription *', 'number', 2000)}{field('monthlyFee', 'Mensualité *', 'number', 1000)}
            {field('annualTotal', 'Total annuel *', 'number', 10000)}
            <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="active" /> Définir comme saison active</label>
            <div className="space-y-4 sm:col-span-2"><Alert text={failure} /><ModalFooter><Button variant="outline" onClick={() => setOpen(false)}>Annuler</Button><Button type="submit">Enregistrer</Button></ModalFooter></div>
          </form>
        </Modal>
      )}
    </div>
  );
}
