import { useEffect, useRef, useState } from 'react';
import { inputClass, Label } from '../components/Modal';
import { Tabs } from '../components/Tabs';
import { Button, Card, PageHeader, StateView } from '../components/ui';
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
  const card = kind === 'Carte d’accès';
  const height = card ? 370 : 800;
  canvas.width = WIDTH * SCALE;
  canvas.height = height * SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(SCALE, SCALE);
  if (card) return drawCard(ctx, fields, logo);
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

/** Carte d'accès, telle que dans la maquette. */
function drawCard(ctx: CanvasRenderingContext2D, f: Fields, logo: HTMLImageElement | null) {
  const text = (value: string, x: number, y: number, font: string, color: string) => {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(value, x, y, WIDTH - x - 20);
  };
  ctx.fillStyle = '#0b0f1a';
  ctx.fillRect(0, 0, WIDTH, 370);
  if (logo) ctx.drawImage(logo, 36, 100, 155, 155);
  text('VOVINAM VIET VO DAO · CLUB UGB', 236, 110, 'bold 13px sans-serif', '#f0e620');
  text('CARTE DE MEMBRE', 236, 134, '13px sans-serif', '#c5cbd8');
  text(`${f.firstName || 'Prénom'} ${f.lastName || 'NOM'}`, 236, 172, 'bold 32px sans-serif', '#ffffff');
  text(`● Ceinture ${(f.grade || '—').toLowerCase()}`, 236, 206, '15px sans-serif', '#ffffff');
  ([['Matricule', f.number || '—', 236], ['Saison', f.season || '2026-2027', 335], ['Valide jusqu’au', f.deadline || '31/07/2027', 440]] as const).forEach(([label, value, x]) => {
    text(label, x, 244, '12px sans-serif', '#c5cbd8');
    text(value, x, 266, 'bold 14px monospace', '#ffffff');
  });
  ([['#f0e620', 0, 385], ['#cc3426', 385, 105], ['#2e3192', 490, 110]] as const).forEach(([color, x, width]) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, 359, width, 11);
  });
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
  const text = content(kind, fields);

  const relevant: Record<Kind, (keyof Fields)[]> = {
    'Carte d’accès': ['firstName', 'lastName', 'grade', 'number', 'season', 'deadline'],
    Rappel: ['firstName', 'lastName', 'month', 'amount', 'deadline'],
    Renouvellement: ['firstName', 'lastName', 'season', 'amount', 'deadline'],
    Règlement: ['season'], Principes: [], Programme: ['season'], Passage: ['firstName', 'lastName', 'deadline'],
  };
  const labels: Record<keyof Fields, string> = { firstName: 'Prénom', lastName: 'Nom', grade: 'Grade', number: 'Matricule', season: 'Saison', month: 'Mois dû', amount: 'Montant (FCFA)', deadline: kind === 'Carte d’accès' ? 'Valide jusqu’au' : 'Date limite' };

  return (
    <div className="space-y-5">
      <div className="print:hidden">
        <PageHeader title="Cartes & Documents" subtitle="Générez et exportez les supports officiels du club en PNG ou PDF.">
          <Button variant="outline" onClick={exportPng}>Exporter en PNG</Button>
          <Button onClick={() => window.print()}>Exporter en PDF</Button>
        </PageHeader>
      </div>
      <Tabs value={kind} onChange={setKind} items={kinds.map((k) => ({ id: k, label: k }))} />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Card className="space-y-4 print:hidden">
          <h2 className="font-semibold">Contenu du document</h2>
          {relevant[kind].includes('firstName') && (
            <Label text="Pré-remplir depuis un membre">
              <select className={inputClass} defaultValue="" onChange={(e) => {
                const m = data.find((x) => x.id === e.target.value);
                if (m) setFields({ ...fields, firstName: m.firstName, lastName: m.lastName, grade: m.grade, number: m.memberNumber });
              }}>
                <option value="">Choisir un membre</option>
                {data.map((m) => <option key={m.id} value={m.id}>{m.firstName} {m.lastName}</option>)}
              </select>
            </Label>
          )}
          {relevant[kind].map((key) => <Label key={key} text={labels[key]}><input className={inputClass} value={fields[key]} onChange={(e) => setFields({ ...fields, [key]: e.target.value })} /></Label>)}
          <p className="text-xs text-ink-muted">L’aperçu se met à jour en direct. Pour le PDF, choisissez « Enregistrer au format PDF ».</p>
        </Card>
        <Card className="print:border-0 print:p-0">
          <h2 className="mb-4 font-semibold print:hidden">Aperçu</h2>
          <div className="rounded-md bg-sunken p-6 print:bg-transparent print:p-0">
            <canvas ref={canvas} role="img" aria-label={[text.title, ...text.lines].join('. ')} className="mx-auto w-full max-w-[600px] rounded-lg shadow-sm print:shadow-none" />
          </div>
        </Card>
      </div>
    </div>
  );
}
