import type { ClubEvent } from '../services/site.types';

/** À venir d'abord (le plus proche en tête), puis les passés du plus récent au plus ancien. */
export function sortEvents(events: ClubEvent[], today: string) {
  const upcoming = events.filter((e) => e.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  const past = events.filter((e) => e.date < today).sort((a, b) => b.date.localeCompare(a.date));
  return [...upcoming, ...past];
}
