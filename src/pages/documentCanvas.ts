/** Dessine les documents sur un canvas : même rendu à l'écran, en PNG et à l'impression. */
import type { Block, Doc, Values } from './documentTemplates';

export const WIDTH = 600;
const PAGE = 848; // proportions A4
const CARD = 370;
const SCALE = 4; // environ 290 points par pouce sur A4
const INK = '#0b0f1a';
const SOFT = '#46526e';
const MUTED = '#6b7691';
const LINE = '#e8e2d5';
const M = 46;
const INNER = WIDTH - 2 * M;

type Ctx = CanvasRenderingContext2D;
const font = (ctx: Ctx, size: number, weight = 400, family = 'Inter, Arial, sans-serif') => { ctx.font = `${weight} ${size}px ${family}`; };

/** Coupe un texte en lignes, y compris un mot plus long que la largeur. */
export function wrap(ctx: Pick<Ctx, 'measureText'>, text: string, max: number): string[] {
  const out: string[] = [];
  for (const paragraph of String(text).split('\n')) {
    let line = '';
    for (const word of paragraph.split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width <= max) { line = next; continue; }
      if (line) out.push(line);
      line = word;
      while (line.length > 1 && ctx.measureText(line).width > max) {
        let cut = line.length - 1;
        while (cut > 1 && ctx.measureText(line.slice(0, cut)).width > max) cut--;
        out.push(line.slice(0, cut));
        line = line.slice(cut);
      }
    }
    out.push(line);
  }
  return out;
}

/** Écrit un paragraphe et renvoie la position sous sa dernière ligne. */
function paragraph(ctx: Ctx, text: string, x: number, y: number, width: number, size: number, color: string, weight = 400) {
  font(ctx, size, weight);
  ctx.fillStyle = color;
  for (const line of wrap(ctx, text, width)) { ctx.fillText(line, x, y + size); y += size * 1.5; }
  return y;
}
const rule = (ctx: Ctx, y: number, x = M, width = INNER) => { ctx.fillStyle = LINE; ctx.fillRect(x, y, width, 1); };

function block(ctx: Ctx, b: Block, y: number, s: number): number {
  switch (b.type) {
    case 'text':
      return paragraph(ctx, b.text, M, y, INNER, (b.muted ? 11 : 13.5) * s, b.muted ? MUTED : INK, b.bold ? 700 : 400) + 8 * s;
    case 'articles':
      b.rows.forEach(([title, text], i) => {
        y = paragraph(ctx, `Article ${i + 1} — ${title}`, M, y, INNER, 14 * s, INK, 700);
        if (text) y = paragraph(ctx, text, M, y, INNER, 12.5 * s, SOFT);
        rule(ctx, y + 5 * s);
        y += 13 * s;
      });
      return y;
    case 'numbered':
      b.rows.forEach(([title, text], i) => {
        font(ctx, 14 * s, 700, '"JetBrains Mono", monospace');
        ctx.fillStyle = '#2e3192';
        ctx.fillText(String(i + 1).padStart(2, '0'), M, y + 14 * s);
        const left = paragraph(ctx, title, M + 36, y, 168, 14 * s, INK, 700);
        const right = paragraph(ctx, text, M + 214, y, INNER - 214, 13 * s, SOFT);
        y = Math.max(left, right);
        rule(ctx, y + 5 * s);
        y += 13 * s;
      });
      return y;
    case 'table': {
      const size = 13 * s;
      // la hauteur d'une ligne suit la plus longue des deux colonnes
      const heights = b.rows.map(([label, value]) => {
        font(ctx, 12 * s);
        const left = wrap(ctx, label, 158).length * 12 * s * 1.5;
        font(ctx, size, 600);
        return Math.max(left, wrap(ctx, value, INNER - 204).length * size * 1.5) + 12 * s;
      });
      ctx.fillStyle = '#f3efe7';
      ctx.fillRect(M, y, INNER, heights.reduce((a, h) => a + h, 0) + 12 * s);
      y += 6 * s;
      b.rows.forEach(([label, value], i) => {
        paragraph(ctx, label, M + 14, y + 6 * s, 158, 12 * s, MUTED);
        paragraph(ctx, value, M + 184, y + 5 * s, INNER - 204, size, INK, 600);
        y += heights[i];
        if (i < b.rows.length - 1) { ctx.fillStyle = '#ddd5c4'; ctx.fillRect(M + 14, y, INNER - 28, 1); }
      });
      return y + 18 * s;
    }
    case 'bullets':
      y = paragraph(ctx, b.title.toUpperCase(), M, y, INNER, 11 * s, MUTED, 700) + 4 * s;
      for (const line of b.lines) y = paragraph(ctx, `•  ${line}`, M, y, INNER, 13.5 * s, INK) + 3 * s;
      return y + 8 * s;
  }
}

/** En-tête, titre et blocs ; renvoie la hauteur occupée. */
function page(ctx: Ctx, doc: Doc, logo: CanvasImageSource | null, s: number) {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, WIDTH, PAGE);
  if (logo) ctx.drawImage(logo, M, 32, 60, 60);
  font(ctx, 17, 700);
  ctx.fillStyle = INK;
  ctx.fillText('VOVINAM VIET VO DAO', M + 74, 58);
  font(ctx, 11.5);
  ctx.fillStyle = SOFT;
  ctx.fillText('Club UGB · Université Gaston Berger, Saint-Louis', M + 74, 77);
  ([['#f0e620', 0, 0.6], ['#cc3426', 0.6, 0.2], ['#2e3192', 0.8, 0.2]] as const).forEach(([color, from, size]) => {
    ctx.fillStyle = color;
    ctx.fillRect(M + INNER * from, 108, INNER * size, 5);
  });
  let y = paragraph(ctx, doc.title.toUpperCase(), M, 132, INNER, 25 * Math.min(1.1, s), INK, 800);
  y = paragraph(ctx, doc.subtitle, M, y, INNER, 13 * s, MUTED) + 14 * s;
  for (const b of doc.blocks) y = block(ctx, b, y, s);
  return y;
}

function setup(canvas: HTMLCanvasElement, height: number) {
  canvas.width = WIDTH * SCALE;
  canvas.height = height * SCALE;
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  return ctx;
}

/** Choisit la plus grande taille de texte qui tient sur une page. Renvoie false si le texte est trop long. */
export function drawDocument(canvas: HTMLCanvasElement, doc: Doc, logo: CanvasImageSource | null): boolean {
  const ctx = setup(canvas, PAGE);
  const limit = PAGE - 56;
  let s = 1.5;
  while (page(ctx, doc, logo, s) > limit && s > 0.62) s -= 0.04;
  const fits = page(ctx, doc, logo, s) <= limit;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, limit, WIDTH, PAGE - limit);
  rule(ctx, limit + 12);
  font(ctx, 10.5);
  ctx.fillStyle = MUTED;
  ctx.fillText('Vovinam Viet Vo Dao Club UGB · Saint-Louis, Sénégal · www.vovinamugb.com', M, limit + 32);
  return fits;
}

export function drawCard(canvas: HTMLCanvasElement, v: Values, logo: CanvasImageSource | null) {
  const ctx = setup(canvas, CARD);
  const text = (value: string, x: number, y: number, size: number, weight: number, color: string) => {
    font(ctx, size, weight);
    ctx.fillStyle = color;
    ctx.fillText(value, x, y, WIDTH - x - 20);
  };
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, WIDTH, CARD);
  if (logo) ctx.drawImage(logo, 32, 96, 164, 164);
  text('VOVINAM VIET VO DAO · CLUB UGB', 228, 96, 15, 700, '#f0e620');
  text('CARTE DE MEMBRE', 228, 122, 15, 400, '#c5cbd8');
  text(`${v.firstName} ${v.lastName}`, 228, 170, 34, 700, '#ffffff');
  text(`● Ceinture ${v.grade.toLowerCase()}`, 228, 206, 18, 500, '#ffffff');
  ([['Matricule', v.number, 228], ['Saison', v.season, 352], ['Valide jusqu’au', v.until, 472]] as const).forEach(([label, value, x]) => {
    text(label, x, 260, 13, 400, '#c5cbd8');
    text(value, x, 286, 16, 700, '#ffffff');
  });
  ([['#f0e620', 0, 385], ['#cc3426', 385, 105], ['#2e3192', 490, 110]] as const).forEach(([color, x, width]) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, CARD - 12, width, 12);
  });
}
