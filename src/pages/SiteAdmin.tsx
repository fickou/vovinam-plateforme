import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { FileBox } from '../components/FileBox';
import { Tabs } from '../components/Tabs';
import { subscribe } from '../services/live';
import { Button, Card, PageHeader, StateView } from '../components/ui';
import { services } from '../services';
import { readImage } from './readImage';
import { categories, type Category, type ClubEvent, type Photo, type SiteContent } from '../services/site.types';

type Key = keyof SiteContent;
const tabs: { name: string; keys: Key[] }[] = [
  { name: 'Hero', keys: ['hero', 'stats'] }, { name: 'À propos', keys: ['about'] },
  { name: 'Philosophie', keys: ['philosophy'] }, { name: 'Horaires', keys: ['schedule', 'phases', 'benefits'] },
  { name: 'Contact', keys: ['contact', 'faq'] }, { name: 'Mot & témoignages', keys: ['word', 'testimonials'] }, { name: 'Galerie', keys: [] }, { name: 'Événements', keys: [] },
];
const labels: Record<string, string> = {
  word: 'Mot du responsable', testimonials: 'Témoignages', name: 'Nom', role: 'Fonction ou parcours', hero: 'Texte d’accueil', stats: 'Chiffres clés', about: 'À propos', philosophy: 'Philosophie', schedule: 'Créneaux', phases: 'Phases d’apprentissage',
  benefits: 'Bénéfices', contact: 'Coordonnées', faq: 'Questions fréquentes', badge: 'Badge', title: 'Titre', subtitle: 'Sous-titre',
  primaryLabel: 'Bouton principal · libellé', primaryLink: 'Bouton principal · lien', secondaryLabel: 'Bouton secondaire · libellé',
  secondaryLink: 'Bouton secondaire · lien', image: 'Image (adresse)', value: 'Valeur', label: 'Libellé', text: 'Description',
  pillars: 'Piliers', quote: 'Citation', principles: 'Principes', day: 'Jour', hours: 'Horaire', place: 'Lieu',
  phone: 'Téléphone', whatsapp: 'WhatsApp', email: 'Email', question: 'Question', answer: 'Réponse',
};
const input = 'field w-full';
const long = new Set(['subtitle', 'text', 'quote', 'answer']);

/** Affiche un champ par texte, quelle que soit la forme de la section. */
function Editor({ value, name, onChange }: { value: unknown; name: string; onChange: (v: unknown) => void }) {
  if (typeof value === 'string') {
    const wide = long.has(name);
    return (
      <label className={`block text-xs font-medium text-ink-soft ${wide ? 'sm:col-span-2' : ''}`}>{labels[name] ?? name}
        {wide
          ? <textarea className={`${input} mt-1.5 !h-24 py-2 font-normal`} value={value} onChange={(e) => onChange(e.target.value)} />
          : <input className={`${input} mt-1.5 font-normal`} value={value} onChange={(e) => onChange(e.target.value)} />}
      </label>
    );
  }
  // l'image d'accueil a son propre champ de téléversement
  const entries = Object.entries(value as object).filter(([key]) => key !== 'image' && key !== 'slides' && key !== 'photo');
  const list = Array.isArray(value);
  return (
    <fieldset className="grid gap-4 sm:col-span-2 sm:grid-cols-2">
      <legend className="mb-3 font-semibold">{labels[name] ?? name}</legend>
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
  useEffect(() => subscribe(load), [load]);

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
  useEffect(() => subscribe(load), [load]);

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
      <p className="text-sm text-ink-soft">Les événements s’affichent sur le site public, rubrique « Actualités ».</p>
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
    <div className="space-y-5">
      <PageHeader title="Site Public" subtitle="Contenu de la vitrine : textes, images, horaires, contacts, galerie.">
        <Link to="/" className="rounded-md border border-line-strong/70 bg-raised px-4 py-2 text-sm font-semibold">Voir le site public</Link>
        {tab.keys.length > 0 && <Button onClick={save}>Enregistrer les modifications</Button>}
      </PageHeader>
      <Tabs value={tab.name} onChange={(name) => { setTab(tabs.find((t) => t.name === name) ?? tabs[0]); setSaved(false); }} items={tabs.map((t) => ({ id: t.name, label: t.name }))} />
      {saved && <p role="status" className="rounded-md bg-success-subtle p-3 text-sm text-success">Modifications enregistrées.</p>}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      {tab.name === 'Hero' && (
        <Card>
          <h2 className="font-semibold">Diaporama d’accueil</h2>
          <p className="mb-3 mt-1 text-xs text-ink-muted">Jusqu’à 5 photos prises en largeur. Sans choix, les 4 dernières photos de la galerie sont utilisées.</p>
          <div className="mb-3 flex flex-wrap gap-3">
            {(content.hero.slides ?? []).map((src, i) => (
              <figure key={i} className="text-center">
                <img src={src} alt={`Image ${i + 1}`} className="h-20 w-32 rounded-md object-cover" />
                <button type="button" className="text-xs text-danger underline" onClick={() => { setSaved(false); setContent((c) => c && { ...c, hero: { ...c.hero, slides: c.hero.slides?.filter((_, k) => k !== i) } }); }}>Retirer</button>
              </figure>
            ))}
          </div>
          {(content.hero.slides?.length ?? 0) < 5 && (
            <FileBox title="Ajouter une photo" hint="JPG ou PNG, 2 Mo maximum, puis « Enregistrer les modifications »" button="Choisir une image" image=""
              onImage={(image) => { setSaved(false); setContent((c) => c && { ...c, hero: { ...c.hero, slides: [...(c.hero.slides ?? []), image] } }); }} />
          )}
        </Card>
      )}
      {tab.name === 'Mot & témoignages' && (
        <Card>
          <h2 className="mb-3 font-semibold">Photo du responsable</h2>
          <FileBox title="Portrait" hint="JPG ou PNG, 2 Mo maximum, puis « Enregistrer les modifications »" button="Choisir une image" image={content.word.photo}
            onImage={(photo) => { setSaved(false); setContent((c) => c && { ...c, word: { ...c.word, photo } }); }} />
          <p className="mt-3 text-xs text-ink-muted">Ne publiez un nom, une photo ou un témoignage qu’avec l’accord de la personne.</p>
        </Card>
      )}
      {tab.name === 'Galerie' && <Gallery />}
      {tab.name === 'Événements' && <Events />}
      {tab.keys.map((key) => (
        <Card key={key}><Editor name={key} value={content[key]} onChange={(v) => { setSaved(false); setContent((c) => c && { ...c, [key]: v }); }} /></Card>
      ))}
      {tab.name === 'Hero' && (
        <Card>
          <h2 className="mb-3 font-semibold">Image d’accueil</h2>
          <FileBox title="Glissez une image ou choisissez un fichier" hint="JPG ou PNG, 2 Mo maximum" button="Choisir une image" image={content.hero.image}
            onImage={(image) => { setSaved(false); setContent((c) => c && { ...c, hero: { ...c.hero, image } }); }} />
        </Card>
      )}
    </div>
  );
}
