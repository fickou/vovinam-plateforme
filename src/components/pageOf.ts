/** Découpe une liste ; une page hors limites (après une suppression) revient à la dernière. */
export function pageOf<T>(items: T[], page: number, size: number) {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(Math.max(1, page), pages);
  return { current, pages, rows: items.slice((current - 1) * size, current * size) };
}
