import type { ClubEvent, Photo, SiteService } from '../site.types';
import { categories } from '../site.types';
import type { Scenario } from '.';
import { defaultContent } from '../defaultContent';

const range = <T,>(n: number, make: (i: number) => T) => Array.from({ length: n }, (_, i) => make(i + 1));

export function createMockSite(scenario: () => Scenario, delay: number): SiteService {
  let content = structuredClone(defaultContent);
  let photos: Photo[] = range(8, (i) => ({ id: `p${i}`, title: `Photo ${i}`, category: categories[i % 3], image: '' }));
  let events: ClubEvent[] = [{ id: 'e1', title: 'Passage de grade', date: '2026-12-20', description: '', images: [] }];
  let next = 100;

  async function read<T>(data: T, empty: T): Promise<T> {
    const s = scenario();
    if (s === 'loading') return new Promise<T>(() => {});
    await new Promise<void>((r) => setTimeout(r, delay));
    if (s === 'error') throw { code: 'mock_error', message: 'Erreur simulée' };
    return structuredClone(s === 'empty' ? empty : data);
  }

  return {
    getContent: () => read(content, content),
    saveContent: async (c) => { content = structuredClone(c); },
    listPhotos: () => read(photos, []),
    addPhoto: async (p) => { photos = [{ ...p, id: `p${next++}` }, ...photos]; },
    removePhoto: async (id) => { photos = photos.filter((p) => p.id !== id); },
    listEvents: () => read(events, []),
    addEvent: async (e) => { events = [...events, { ...e, id: `e${next++}` }]; },
    removeEvent: async (id) => { events = events.filter((e) => e.id !== id); },
  };
}
