import { money } from './format';

/** Dessine une liste de cotisation et la télécharge en PNG. */
export function exportListPng(title: string, rows: [string, number][], totals: [string, number][]) {
  const width = 900;
  const line = 34;
  const scale = 2;
  const height = 130 + (rows.length + totals.length) * line + 40;
  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(scale, scale);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#0b0f1a';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Vovinam Viet Vo Dao — Club UGB', 40, 50);
  ctx.font = '18px sans-serif';
  ctx.fillText(title, 40, 82, width - 80);

  let y = 130;
  const draw = ([label, amount]: [string, number]) => {
    ctx.textAlign = 'left';
    ctx.fillText(label, 40, y, 600);
    ctx.textAlign = 'right';
    ctx.fillText(money(amount), width - 40, y);
    ctx.fillStyle = '#e8e2d5';
    ctx.fillRect(40, y + 10, width - 80, 1);
    ctx.fillStyle = '#0b0f1a';
    y += line;
  };
  ctx.font = '15px sans-serif';
  rows.forEach(draw);
  y += 20;
  ctx.font = 'bold 16px sans-serif';
  totals.forEach(draw);

  const link = document.createElement('a');
  link.download = `${title.replace(/[^\p{L}\p{N}]+/gu, '-')}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
