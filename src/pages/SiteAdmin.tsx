import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, StateView } from '../components/ui';
import { services } from '../services';
import { readImage } from './readImage';
import { categories, type Category, type ClubEvent, type Photo, type SiteContent } from '../services/site.types';

type Key = keyof SiteContent;
const tabs: { name: string; keys: Key[] }[] = [
  { name: 'Hero', keys: ['hero', 'stats'] }, { name: 'À propos', keys: ['about'] },
  { name: 'Philosophie', keys: ['philosophy'] }, { name: 'Horaires', keys: ['schedule', 'phases', 'benefits'] },
  { name: 'Contact', keys: ['contact', 'faq'] }, { name: 'Galerie', keys: [] }, { name: 'Événements', keys: [] },
];
const labels: Record<string, string> = {
  hero: 'Texte d’accueil', stats: 'Chiffres clés', about: 'À propos', philosophy: 'Philosophie', schedule: 'Créneaux', phases: 'Phases d’apprentissage',
  benefits: 'Bénéfices', contact: 'Coordonnées', faq: 'Questions fréquentes', badge: 'Badge', title: 'Titre', subtitle: 'Sous-titre',
  primaryLabel: 'Bouton principal · libellé', primaryLink: 'Bouton principal · lien', secondaryLabel: 'Bouton secondaire · libellé',
  secondaryLink: 'Bouton secondaire · lien', image: 'Image (adresse)', value: 'Valeur', label: 'Libellé', text: 'Description',
  pillars: 'Piliers', quote: 'Citation', principles: 'Principes', day: 'Jour', hours: 'Horaire', place: 'Lieu',
  phone: 'Téléphone', whatsapp: 'WhatsApp', email: 'Email', question: 'Question', answer: 'Réponse',
};
const input = 'w-full rounded-md border border-line bg-raised px-3 py-2 text-sm';

/** Affiche un champ par texte, quelle que soit la forme de la section. */
function Editor({ value, name, onChange }: { value: unknown; name: string; onChange: (v: unknown) => void }) {
  if (typeof value === 'string') {
    return (
      <label className="block text-sm font-semibold">{labels[name] ?? name}
        <input className={`${input} mt-1 font-normal`} value={value} onChange={(e) => onChange(e.target.value)} />
      </label>
    );
  }
  // l'image d'accueil a son propre champ de téléversement
  const entries = Object.entries(value as object).filter(([key]) => key !== 'image');
  const list = Array.isArray(value);
  return (
    <fieldset className="space-y-3 rounded-lg border border-line p-3">
      <legend className="px-1 font-semibold">{labels[name] ?? name}</legend>
      {entries.map(([key, child]) => (
        <Editor key={key} value={child} name={list ? `${Number(key) + 1}` : key}
          onChange={(next) => onChange(list
            ? (value as unknown[]).map((v, i) => (i === Number(key) ? next : v))
            : { ...(value as object), [key]: next })} />
      ))}
    </fieldset>
  );
}

function Gallery() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [error, setError] = useState('');
  const load = useCallback(() => { services.site.listPhotos().then(setPhotos).catch(() => setError('Chargement impossible.')); }, []);
  useEffect(load, [load]);

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const file = data.get('file') as File;
    setError('');
    try {
      await services.site.addPhoto({ title: String(data.get('title')), category: data.get('category') as Category, image: await readImage(file) });
    } catch (err) {
      return setError((err as Error).message);
    }
    form.reset();
    load();
  }

  return (
    <div className="space-y-4">
      <Card>
        <form onSubmit={add} className="space-y-3">
          <input className={input} type="file" name="file" accept="image/png,image/jpeg" aria-label="Image" required />
          <input className={input} name="title" placeholder="Titre de la photo" aria-label="Titre" required />
          <select className={input} name="category" aria-label="Catégorie">{categories.map((c) => <option key={c}>{c}</option>)}</select>
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          <Button type="submit">Ajouter à la galerie</Button>
        </form>
      </Card>
      {photos.length === 0 && <StateView title="Aucune photo publiée." />}
      {photos.map((p) => (
        <Card key={p.id}>
          <div className="flex items-center justify-between gap-3">
            <p>{p.title} <span className="text-xs text-ink-muted">· {p.category}</span></p>
            <Button variant="outline" onClick={async () => { if (window.confirm(`Supprimer « ${p.title} » ?`)) { await services.site.removePhoto(p.id); load(); } }}>Supprimer</Button>
          </div>
        </Card>
      ))}
    </div>
  );
}

function Events() {
  const [events, setEvents] = useState<ClubEvent[]>([]);
  const [error, setError] = useState('');
  const load = useCallback(() => { services.site.listEvents().then(setEvents).catch(() => setError('Chargement impossible.')); }, []);
  useEffect(load, [load]);

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setError('');
    try {
      const files = (data.getAll('images') as File[]).filter((f) => f.size > 0);
      const images = await Promise.all(files.map(readImage));
      await services.site.addEvent({ title: String(data.get('title')), date: String(data.get('date')), description: String(data.get('description')), images });
    } catch (err) {
      return setError((err as Error).message);
    }
    form.reset();
    load();
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-soft">Les événements sont enregistrés ici mais ne sont pas affichés sur le site public.</p>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <Card>
        <form onSubmit={add} className="space-y-3">
          <input className={input} name="title" placeholder="Titre de l’événement" aria-label="Titre" required />
          <input className={input} name="date" type="date" aria-label="Date" required />
          <textarea className={input} name="description" placeholder="Description" aria-label="Description" />
          <input className={input} type="file" name="images" accept="image/png,image/jpeg" multiple aria-label="Images de l’événement" />
          <Button type="submit">Créer l’événement</Button>
        </form>
      </Card>
      {events.map((ev) => (
        <Card key={ev.id}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p>{ev.title} <span className="text-xs text-ink-muted">· {ev.date.split('-').reverse().join('/')}</span></p>
              <div className="mt-2 flex flex-wrap gap-2">
                {ev.images.map((src, i) => <img key={i} src={src} alt="" className="h-12 w-12 rounded-sm object-cover" />)}
              </div>
            </div>
            <Button variant="outline" onClick={async () => { if (window.confirm(`Supprimer « ${ev.title} » ?`)) { await services.site.removeEvent(ev.id); load(); } }}>Supprimer</Button>
          </div>
        </Card>
      ))}
    </div>
  );
}

export function SiteAdmin() {
  const [content, setContent] = useState<SiteContent | null>(null);
  const [tab, setTab] = useState(tabs[0]);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const load = useCallback(() => {
    setError('');
    services.site.getContent().then(setContent).catch(() => setError('Chargement impossible.'));
  }, []);
  useEffect(load, [load]);

  if (error && !content) return <StateView title={error} action={<Button onClick={load}>Réessayer</Button>} />;
  if (!content) return <StateView title="Chargement…" />;

  async function save() {
    if (!content) return;
    setError('');
    try {
      await services.site.saveContent(content);
      setSaved(true);
    } catch {
      setError('Enregistrement impossible.');
    }
  }

  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Site public</h1>
        <Link to="/" className="text-sm text-secondary underline">Voir le site public</Link>
      </div>
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => <Button key={t.name} variant={t.name === tab.name ? 'primary' : 'outline'} onClick={() => { setTab(t); setSaved(false); }}>{t.name}</Button>)}
      </div>
      {tab.name === 'Hero' && (
        <Card>
          <label className="block text-sm font-semibold">Image d’accueil
            <input className={`${input} mt-1 font-normal`} type="file" accept="image/png,image/jpeg"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setError('');
                try {
                  const image = await readImage(file);
                  setSaved(false);
                  setContent((c) => c && { ...c, hero: { ...c.hero, image } });
                } catch (err) {
                  setError((err as Error).message);
                }
              }} />
          </label>
          <img src={content.hero.image || '/logo.png'} alt="Aperçu" className="mt-3 h-32 object-contain" />
        </Card>
      )}
      {tab.name === 'Galerie' && <Gallery />}
      {tab.name === 'Événements' && <Events />}
      {tab.keys.map((key) => (
        <Editor key={key} name={key} value={content[key]} onChange={(v) => { setSaved(false); setContent({ ...content, [key]: v }); }} />
      ))}
      {tab.keys.length > 0 && <Button onClick={save}>Enregistrer les modifications</Button>}
      {saved && <p role="status" className="rounded-md bg-success-subtle p-3 text-sm text-success">Modifications enregistrées.</p>}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}
