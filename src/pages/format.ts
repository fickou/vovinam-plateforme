export const money = (n: number) => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} FCFA`;
export const date = (iso: string) => (iso ? iso.split('-').reverse().join('/') : '—');

/** Numéros des mois couverts par une saison, dans l'ordre (ex. décembre → juillet). */
export function seasonMonths(start: string, end: string): number[] {
  const [y1, m1] = start.split('-').map(Number);
  const [y2, m2] = end.split('-').map(Number);
  const count = Math.max(0, (y2 - y1) * 12 + m2 - m1 + 1);
  return Array.from({ length: count }, (_, i) => ((m1 - 1 + i) % 12) + 1);
}
