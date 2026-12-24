import { useEffect, useRef, useState } from 'react';
import { inputClass, Label } from '../components/Modal';
import { Button, Card, StateView } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { services } from '../services';
import { content, kinds, type Fields, type Kind } from './documentTemplates';

const fetchMembers = () => services.members.list();
const WIDTH = 600;
const SCALE = 3;

/** Coupe un texte en lignes qui tiennent dans la largeur. */
function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  return text.split(' ').reduce<string[]>((lines, word) => {
    const last = lines[lines.length - 1];
    if (last !== undefined && ctx.measureText(`${last} ${word}`).width <= max) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
    return lines;
  }, []);
}

function draw(canvas: HTMLCanvasElement, kind: Kind, fields: Fields, logo: HTMLImageElement | null) {
  const height = kind === 'Carte d’accès' ? 380 : 800;
  canvas.width = WIDTH * SCALE;
  canvas.height = height * SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(SCALE, SCALE);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, WIDTH, height);
  ctx.fillStyle = '#1c1f5c';
  ctx.fillRect(0, 0, WIDTH, 10);
  if (logo) ctx.drawImage(logo, 40, 34, 72, 72);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('VOVINAM VIET VO DAO', 130, 66);
  ctx.font = '13px sans-serif';
  ctx.fillText('Club UGB · Université Gaston Berger, Saint-Louis', 130, 90);
  const { title, lines } = content(kind, fields);
  ctx.fillStyle = '#cc3426';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(title, 40, 160);
  ctx.fillStyle = '#0b0f1a';
  ctx.font = '16px sans-serif';
  let y = 205;
  for (const line of lines) {
    for (const part of wrap(ctx, line, WIDTH - 80)) { ctx.fillText(part, 40, y); y += 26; }
    y += 8;
  }
}

export function Documents() {
  const { data, error, reload } = useLoad(fetchMembers);
  const [kind, setKind] = useState<Kind>('Carte d’accès');
  const [fields, setFields] = useState<Fields>({ firstName: '', lastName: '', grade: '', number: '', season: '2026-2027', month: '', amount: '', deadline: '' });
  const [logo, setLogo] = useState<HTMLImageElement | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const image = new Image();
    image.onload = () => setLogo(image);
    image.src = '/logo.png';
  }, []);
  useEffect(() => { if (canvas.current) draw(canvas.current, kind, fields, logo); }, [data, kind, fields, logo]);

  if (error) return <StateView title={error} action={<Button onClick={reload}>Réessayer</Button>} />;
  if (!data) return <StateView title="Chargement…" />;

  const exportPng = () => {
    if (!canvas.current) return;
    const link = document.createElement('a');
    link.download = `${kind.replace(/[^\p{L}]+/gu, '-')}.png`;
    link.href = canvas.current.toDataURL('image/png');
    link.click();
  };
  const field = (key: keyof Fields, label: string) => (
    <Label text={label}><input className={inputClass} value={fields[key]} onChange={(e) => setFields({ ...fields, [key]: e.target.value })} /></Label>
  );
  const text = content(kind, fields);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <h1 className="text-3xl font-bold">Cartes &amp; Documents</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportPng}>Exporter en PNG</Button>
          <Button onClick={() => window.print()}>Exporter en PDF</Button>
        </div>
      </div>
      <p className="text-xs text-ink-muted print:hidden">Pour le PDF, choisissez « Enregistrer au format PDF » dans la fenêtre d’impression.</p>
      <div className="flex flex-wrap gap-2 print:hidden">{kinds.map((k) => <Button key={k} variant={k === kind ? 'primary' : 'outline'} onClick={() => setKind(k)}>{k}</Button>)}</div>
      <div className="grid gap-4 lg:grid-cols-[1fr_600px]">
        <div className="print:hidden">
          <Card><div className="space-y-3">
            <Label text="Pré-remplir depuis un membre">
              <select className={inputClass} defaultValue="" onChange={(e) => {
                const m = data.find((x) => x.id === e.target.value);
                if (m) setFields({ ...fields, firstName: m.firstName, lastName: m.lastName, grade: m.grade, number: m.memberNumber });
              }}>
                <option value="">Choisir un membre</option>
                {data.map((m) => <option key={m.id} value={m.id}>{m.firstName} {m.lastName}</option>)}
              </select>
            </Label>
            {field('firstName', 'Prénom')}{field('lastName', 'Nom')}{field('grade', 'Grade')}{field('number', 'Matricule')}
            {field('season', 'Saison')}{field('month', 'Mois dû')}{field('amount', 'Montant (FCFA)')}{field('deadline', 'Date limite ou de validité')}
          </div></Card>
        </div>
        <canvas ref={canvas} role="img" aria-label={[text.title, ...text.lines].join('. ')} className="w-full max-w-[600px] rounded-lg border border-line print:border-0" />
      </div>
    </div>
  );
}
