import { useState } from 'react';
import { inputClass, Label } from '../components/Modal';
import { ArrowDown, ArrowUp, X } from 'lucide-react';
import { Badge, Button, Card, PageHeader, StateView } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { services } from '../services';
import { date } from './format';

const fetchMembers = () => services.members.list();
const grades = ['Bleue', 'Jaune', 'Rouge'];

export function GradeExam() {
  const { data, error, reload } = useLoad(fetchMembers);
  const [info, setInfo] = useState({ title: 'Examen de passage de grade', day: '', time: '', place: '', organisation: 'Vovinam Viet Vo Dao Club UGB', examiner: '' });
  const [candidates, setCandidates] = useState<{ id: string; target: string }[]>([]);
  const [query, setQuery] = useState('');

  if (error) return <StateView title={error} action={<Button onClick={reload}>Réessayer</Button>} />;
  if (!data) return <StateView title="Chargement…" />;
  const find = (id: string) => data.find((m) => m.id === id);
  const available = data.filter((m) => m.status !== 'former' && !candidates.some((c) => c.id === m.id)
    && `${m.firstName} ${m.lastName}`.toLowerCase().includes(query.toLowerCase()));
  const move = (from: number, to: number) => setCandidates((list) => {
    const next = [...list];
    [next[from], next[to]] = [next[to], next[from]];
    return next;
  });
  const field = (key: keyof typeof info, label: string, type = 'text') => (
    <Label text={label}><input className={inputClass} type={type} value={info[key]} onChange={(e) => setInfo({ ...info, [key]: e.target.value })} /></Label>
  );

  return (
    <div className="space-y-4">
      <div className="print:hidden">
        <PageHeader title="Passage de Grade" subtitle="Composez la feuille officielle de l’examen, puis imprimez-la.">
          <Button disabled={candidates.length === 0} onClick={() => window.print()}>Imprimer la feuille</Button>
        </PageHeader>
      </div>
      <p className="rounded-md border border-secondary bg-secondary-subtle px-4 py-3 text-sm print:hidden">Cette feuille n’est pas enregistrée : elle sera perdue si vous rechargez ou quittez la page. Pensez à l’imprimer avant.</p>
      <div className="print:hidden">
        <Card><h2 className="mb-4 font-semibold">Configuration de l’événement</h2><div className="grid gap-4 sm:grid-cols-3">
          {field('title', 'Titre de l’examen')}{field('day', 'Date', 'date')}{field('time', 'Heure', 'time')}
          {field('place', 'Lieu')}{field('organisation', 'Organisation')}{field('examiner', 'Examinateur')}
        </div></Card>
      </div>
      <div className="grid gap-3 md:grid-cols-2 print:hidden">
        <Card>
          <h2 className="font-semibold">Membres disponibles</h2>
          <input className={`${inputClass} mb-3`} placeholder="Rechercher un membre…" aria-label="Rechercher" value={query} onChange={(e) => setQuery(e.target.value)} />
          {available.map((m) => (
            <div key={m.id} className="flex items-center justify-between border-t border-line py-2 text-sm">
              <span className="flex items-center gap-3 font-semibold">{m.firstName} {m.lastName}<Badge tone="neutral">{m.grade || '—'}</Badge></span>
              <button type="button" className="font-semibold" onClick={() => setCandidates([...candidates, { id: m.id, target: '' }])}>Ajouter</button>
            </div>
          ))}
        </Card>
        <Card>
          <h2 className="mb-3 flex items-center justify-between font-semibold">Candidats sélectionnés<Badge tone="info">{candidates.length} candidats</Badge></h2>
          {candidates.map((c, i) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-line py-2 text-sm">
              <span className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary-subtle font-mono text-xs text-secondary">{i + 1}</span>
                <span><strong>{find(c.id)?.firstName} {find(c.id)?.lastName}</strong><span className="block text-xs text-ink-muted">Actuel : {find(c.id)?.grade || '—'}</span></span>
              </span>
              <span className="flex items-center gap-2">
                <input className="w-28 rounded-sm border border-line p-1" list="grades" placeholder="Grade visé" aria-label="Grade visé" value={c.target}
                  onChange={(e) => setCandidates(candidates.map((x) => (x.id === c.id ? { ...x, target: e.target.value } : x)))} />
                <button type="button" aria-label="Monter" disabled={i === 0} onClick={() => move(i, i - 1)}><ArrowUp size={18} /></button>
                <button type="button" aria-label="Descendre" disabled={i === candidates.length - 1} onClick={() => move(i, i + 1)}><ArrowDown size={18} /></button>
                <button type="button" aria-label="Retirer" onClick={() => setCandidates(candidates.filter((x) => x.id !== c.id))}><X size={18} /></button>
              </span>
            </div>
          ))}
          <datalist id="grades">{grades.map((g) => <option key={g} value={g} />)}</datalist>
        </Card>
      </div>
      <h2 className="font-semibold print:hidden">Aperçu de la feuille officielle (A4)</h2>
      <div className="mx-auto max-w-2xl rounded-lg border border-line bg-white p-8 text-black shadow-sm print:max-w-none print:border-0 print:shadow-none">
        <div className="flex items-center gap-3"><img src="/logo.png" alt="" width={56} height={56} /><div><p className="font-bold">{info.organisation}</p><p className="text-lg">{info.title}</p></div></div>
        <p className="my-4 text-sm">Date : {date(info.day)} · Heure : {info.time || '—'} · Lieu : {info.place || '—'} · Examinateur : {info.examiner || '—'}</p>
        <table className="w-full border-collapse text-left text-sm">
          <thead><tr>{['N°', 'Nom', 'Grade actuel', 'Grade visé', 'Résultat'].map((h) => <th key={h} className="border border-gray-400 p-2">{h}</th>)}</tr></thead>
          <tbody>
            {candidates.map((c, i) => (
              <tr key={c.id}>{[i + 1, `${find(c.id)?.firstName} ${find(c.id)?.lastName}`, find(c.id)?.grade, c.target, ''].map((v, k) => <td key={k} className="h-9 border border-gray-400 p-2">{v}</td>)}</tr>
            ))}
          </tbody>
        </table>
        <div className="mt-16 flex justify-between text-sm"><p>Signature de l’examinateur</p><p>Signature du responsable du club</p></div>
      </div>
    </div>
  );
}
