import type { ClubEvent, Photo, SiteContent, SiteService } from '../site.types';
import { categories } from '../site.types';
import type { Scenario } from '.';

const range = <T,>(n: number, make: (i: number) => T) => Array.from({ length: n }, (_, i) => make(i + 1));

const seed: SiteContent = {
  hero: {
    badge: 'Club universitaire · Saint-Louis', title: 'Vovinam Việt Võ Đạo',
    subtitle: 'Un art martial vietnamien pour se dépasser, apprendre et grandir ensemble. Club de l’Université Gaston Berger.',
    primaryLabel: 'Espace Membre', primaryLink: '/connexion',
    secondaryLabel: 'Écrire sur WhatsApp', secondaryLink: 'https://wa.me/221770000000', image: '/logo.png',
  },
  stats: [{ value: '10', label: 'années d’existence' }, { value: '120+', label: 'pratiquants' }, { value: '3', label: 'séances / semaine' }],
  about: {
    title: 'Le Vovinam, une école de vie', text: 'Texte de présentation du club.',
    pillars: [
      { title: 'Technique', text: 'Apprentissage progressif des techniques et des enchaînements.' },
      { title: 'Discipline', text: 'Rigueur, respect et assiduité à l’entraînement.' },
      { title: 'Esprit de groupe', text: 'Une communauté étudiante soudée autour de la pratique.' },
    ],
  },
  philosophy: { quote: 'Être fort pour être utile !', principles: range(10, (i) => `Principe fondateur n°${i}`) },
  schedule: ['Lundi', 'Mercredi', 'Vendredi'].map((day) => ({ day, hours: '18h00 – 20h00', place: 'Lieu d’entraînement' })),
  phases: range(4, (i) => ({ title: `Phase ${i}`, text: 'Description de la phase' })),
  benefits: range(6, (i) => `Bénéfice ${i}`),
  contact: { phone: '77 000 00 00', whatsapp: '221770000000', email: 'contact@exemple.sn', place: 'Université Gaston Berger, Saint-Louis' },
  faq: ['Comment s’inscrire au club ?', 'Quel équipement faut-il prévoir ?', 'À partir de quel niveau peut-on commencer ?', 'Comment payer la cotisation ?']
    .map((question) => ({ question, answer: 'Réponse à la question' })),
};

export function createMockSite(scenario: () => Scenario, delay: number): SiteService {
  let content = structuredClone(seed);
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
