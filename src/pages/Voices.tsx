import { useState } from 'react';
import type { SiteContent } from '../services/site.types';

const eyebrow = 'mb-4 text-[11px] font-semibold uppercase tracking-widest text-[#8a6a10]';

/** Mot du responsable : la section n'apparaît que si un texte est saisi. */
export function Word({ word }: { word: SiteContent['word'] }) {
  if (!word.text.trim()) return null;
  return (
    <section className="bg-raised">
      <div className="mx-auto grid max-w-5xl items-center gap-8 px-5 py-16 md:grid-cols-[1fr_2fr]">
        <img src={word.photo || '/logo.png'} alt={word.name} loading="lazy" className="mx-auto aspect-square w-56 rounded-full object-cover md:w-full md:max-w-xs" />
        <figure>
          <p className={eyebrow}>Le mot du responsable</p>
          <blockquote className="whitespace-pre-line font-display text-2xl font-light leading-relaxed">{word.text}</blockquote>
          <figcaption className="mt-4"><strong>{word.name}</strong><span className="block text-sm text-ink-soft">{word.role}</span></figcaption>
        </figure>
      </div>
    </section>
  );
}

export function Testimonials({ items }: { items: SiteContent['testimonials'] }) {
  const filled = items.filter((t) => t.text.trim() && t.name.trim());
  if (filled.length === 0) return null;
  return (
    <section className="bg-vitrine-sand">
      <div className="mx-auto max-w-6xl px-5 py-16">
        <p className={`${eyebrow} text-center`}>Témoignages</p>
        <h2 className="text-center font-display text-4xl font-light">Ils pratiquent au club</h2>
        <ul className="mt-10 grid gap-5 md:grid-cols-3">
          {filled.map((t, i) => (
            <li key={i} className="rounded-xl border border-line bg-raised p-6 shadow-sm">
              <p aria-hidden="true" className="font-display text-5xl leading-none text-vitrine-gold">“</p>
              <p className="text-sm text-ink-soft">{t.text}</p>
              <p className="mt-4 text-sm"><strong>{t.name}</strong><span className="block text-xs text-ink-muted">{t.role}</span></p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** La carte ne se charge qu'à la demande : moins de données, et rien envoyé à Google avant le clic. */
export function PlaceMap({ place }: { place: string }) {
  const [shown, setShown] = useState(false);
  if (!place.trim()) return null;
  const query = encodeURIComponent(place);
  return (
    <div className="mx-auto max-w-6xl px-5 pb-16">
      {shown ? (
        <iframe title={`Carte : ${place}`} src={`https://www.google.com/maps?q=${query}&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade"
          className="h-80 w-full rounded-xl border border-line" />
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-line bg-vitrine-tint p-8 text-center">
          <p className="font-display text-2xl">Lieu d’entraînement</p>
          <p className="text-sm text-ink-soft">{place}</p>
          <button type="button" className="rounded-md bg-vitrine-deep px-5 py-3 text-sm font-semibold text-white" onClick={() => setShown(true)}>Afficher la carte</button>
        </div>
      )}
      <p className="mt-3 text-center text-sm"><a className="text-secondary underline" href={`https://www.google.com/maps/search/?api=1&query=${query}`} target="_blank" rel="noopener noreferrer">Ouvrir dans Google Maps</a></p>
    </div>
  );
}
