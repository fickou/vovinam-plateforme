import type { SiteContent } from './site.types';

/** Contenu de départ, affiché tant que le CMS n'a rien enregistré. */
const range = <T,>(n: number, make: (i: number) => T) => Array.from({ length: n }, (_, i) => make(i + 1));

export const defaultContent: SiteContent = {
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
      { title: 'Mission', text: 'Former des pratiquants forts, disciplinés et utiles à leur communauté.' },
      { title: 'Vision', text: 'Faire du Vovinam un art martial reconnu et accessible à l’Université Gaston Berger.' },
      { title: 'Valeurs', text: 'Respect, discipline, persévérance et solidarité.' },
    ],
  },
  philosophy: { quote: 'Être fort pour être utile !', principles: range(10, (i) => `Principe fondateur n°${i}`) },
  schedule: ['Lundi', 'Mercredi', 'Vendredi'].map((day) => ({ day, hours: '18h00 – 20h00', place: 'Lieu d’entraînement' })),
  phases: range(4, (i) => ({ title: `Phase ${i}`, text: 'Description de la phase' })),
  benefits: range(6, (i) => `Bénéfice ${i}`),
  // vides : ces sections n'apparaissent qu'une fois remplies dans le CMS
  word: { name: '', role: '', text: '', photo: '' },
  testimonials: Array.from({ length: 3 }, () => ({ name: '', role: '', text: '' })),
  contact: { phone: '77 000 00 00', whatsapp: '221770000000', email: 'contact@exemple.sn', place: 'Université Gaston Berger, Saint-Louis' },
  faq: ['Comment s’inscrire au club ?', 'Quel équipement faut-il prévoir ?', 'À partir de quel niveau peut-on commencer ?', 'Comment payer la cotisation ?']
    .map((question) => ({ question, answer: 'Réponse à la question' })),
};

