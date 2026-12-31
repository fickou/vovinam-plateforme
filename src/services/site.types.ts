export interface Item { title: string; text: string }
export interface Slot { day: string; hours: string; place: string }

export interface SiteContent {
  hero: { badge: string; title: string; subtitle: string; primaryLabel: string; primaryLink: string; secondaryLabel: string; secondaryLink: string; image: string; slides?: string[] };
  stats: { value: string; label: string }[];
  about: { title: string; text: string; pillars: Item[] };
  philosophy: { quote: string; principles: string[] };
  schedule: Slot[];
  phases: Item[];
  benefits: string[];
  word: { name: string; role: string; text: string; photo: string };
  testimonials: { name: string; role: string; text: string }[];
  contact: { phone: string; whatsapp: string; email: string; place: string };
  faq: { question: string; answer: string }[];
}

export const categories = ['Entraînements', 'Compétitions', 'Événements'] as const;
export type Category = (typeof categories)[number];
export interface Photo { id: string; title: string; category: Category; image: string }
export interface ClubEvent { id: string; title: string; date: string; description: string; images: string[] }

export interface SiteService {
  getContent(): Promise<SiteContent>;
  saveContent(content: SiteContent): Promise<void>;
  listPhotos(): Promise<Photo[]>;
  addPhoto(photo: Omit<Photo, 'id'>): Promise<void>;
  removePhoto(id: string): Promise<void>;
  listEvents(): Promise<ClubEvent[]>;
  addEvent(event: Omit<ClubEvent, 'id'>): Promise<void>;
  removeEvent(id: string): Promise<void>;
}
