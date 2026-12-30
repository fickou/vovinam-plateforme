import { useEffect, useRef, useState } from 'react';
import { inputClass, Label } from '../components/Modal';
import { Tabs } from '../components/Tabs';
import { Button, Card, PageHeader, StateView } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { services } from '../services';
import { drawCard, drawDocument } from './documentCanvas';
import { build, defaults, fields, kinds, personal, type Kind, type Values } from './documentTemplates';

const fetchAll = async () => {
  const [members, settings] = await Promise.all([services.members.list(), services.settings.get()]);
  return { members, wave: settings.waveNumber ? `${settings.waveHolder} · ${settings.waveNumber}` : '' };
};

// les textes saisis restent sur cet appareil ; les champs d'une personne ne sont pas mémorisés
const KEY = 'vovinam-documents';
function saved(): Partial<Record<Kind, Values>> {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { return {}; }
}
function remember(all: Partial<Record<Kind, Values>>) {
  try {
    const clean = Object.fromEntries(Object.entries(all).map(([kind, values]) =>
      [kind, Object.fromEntries(Object.entries(values).filter(([k]) => !personal.includes(k)))]));
    localStorage.setItem(KEY, JSON.stringify(clean));
  } catch { /* stockage indisponible */ }
}

export function Documents() {
  const { data, error, reload } = useLoad(fetchAll);
  const [kind, setKind] = useState<Kind>('Carte d’accès');
  const [all, setAll] = useState(saved);
  const [logo, setLogo] = useState<HTMLImageElement | null>(null);
  const [fonts, setFonts] = useState(false);
  const [tooLong, setTooLong] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const values: Values = { ...defaults(kind), ...all[kind] };
  const card = kind === 'Carte d’accès';

  useEffect(() => {
    const image = new Image();
    image.onload = () => setLogo(image);
    image.src = '/logo.png';
    document.fonts.ready.then(() => setFonts(true));
  }, []);
  useEffect(() => {
    if (!canvas.current || !data) return;
    if (kind === 'Carte d’accès') { drawCard(canvas.current, values, logo); setTooLong(false); }
    else setTooLong(!drawDocument(canvas.current, build(kind, values, data.wave), logo));
  });

  if (error) return <StateView title={error} action={<Button onClick={reload}>Réessayer</Button>} />;
  if (!data) return <StateView title="Chargement…" />;

  const update = (patch: Values) => setAll((previous) => {
    const next = { ...previous, [kind]: { ...previous[kind], ...patch } };
    remember(next);
    return next;
  });
  const fill = (id: string) => {
    const m = data.members.find((x) => x.id === id);
    if (m) update({ firstName: m.firstName, lastName: m.lastName, grade: m.grade || '—', number: m.memberNumber });
  };
  const exportPng = () => {
    if (!canvas.current) return;
    const link = document.createElement('a');
    link.download = `${kind.replace(/[^\p{L}]+/gu, '-')}.png`;
    link.href = canvas.current.toDataURL('image/png');
    link.click();
  };
  const label = card ? values : build(kind, values, data.wave);

  return (
    <div className="space-y-5">
      <div className="print:hidden">
        <PageHeader title="Cartes & Documents" subtitle="Saisissez le contenu, puis exportez en PNG ou imprimez en PDF.">
          <Button variant="outline" onClick={exportPng}>Exporter en PNG</Button>
          <Button onClick={() => window.print()}>Imprimer / PDF</Button>
        </PageHeader>
      </div>
      <Tabs value={kind} onChange={setKind} items={kinds.map((k) => ({ id: k, label: k }))} />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] print:block">
        <Card className="space-y-4 print:hidden">
          <h2 className="font-semibold">Contenu du document</h2>
          {fields[kind].some((x) => x.key === 'firstName') && (
            <Label text="Pré-remplir depuis un membre">
              <select key={kind} className={inputClass} defaultValue="" onChange={(e) => fill(e.target.value)}>
                <option value="">Choisir un membre</option>
                {data.members.map((m) => <option key={m.id} value={m.id}>{m.firstName} {m.lastName}</option>)}
              </select>
            </Label>
          )}
          {fields[kind].map((field) => (
            <Label key={`${kind}-${field.key}`} text={field.label}>
              {field.area
                ? <textarea className={`${inputClass} !h-auto py-2 leading-relaxed`} rows={field.value.split('\n').length > 1 ? 10 : 4} value={values[field.key]} onChange={(e) => update({ [field.key]: e.target.value })} />
                : <input className={inputClass} value={values[field.key]} onChange={(e) => update({ [field.key]: e.target.value })} />}
              {field.hint && <span className="mt-1 block text-xs font-normal text-ink-muted">{field.hint}</span>}
            </Label>
          ))}
          <Button variant="outline" onClick={() => { if (window.confirm('Revenir au texte d’exemple ?')) setAll((p) => { const next = { ...p }; delete next[kind]; remember(next); return next; }); }}>Rétablir le texte d’exemple</Button>
          <p className="text-xs text-ink-muted">Les textes sont conservés sur cet appareil uniquement.</p>
        </Card>
        <Card className="lg:sticky lg:top-4 print:static print:border-0 print:p-0">
          <h2 className="mb-4 font-semibold print:hidden">Aperçu {card ? '(format carte)' : '(A4)'}</h2>
          {tooLong && <p role="alert" className="mb-3 rounded-md bg-danger-subtle p-3 text-sm text-danger print:hidden">Le texte dépasse une page : raccourcissez-le.</p>}
          <div className="rounded-md bg-sunken p-4 print:bg-transparent print:p-0">
            <canvas ref={canvas} role="img" aria-label={JSON.stringify(label)} data-fonts={fonts}
              className={`mx-auto w-full max-w-[600px] rounded-lg shadow-sm print:rounded-none print:shadow-none ${card ? 'print:w-[85.6mm]' : 'print:w-[190mm] print:max-w-none'}`} />
          </div>
        </Card>
      </div>
    </div>
  );
}
