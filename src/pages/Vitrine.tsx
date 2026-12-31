import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { subscribe } from '../services/live';
import { Button, StateView } from '../components/ui';
import { services } from '../services';
import { categories, type Category, type ClubEvent, type Photo, type SiteContent } from '../services/site.types';
import { Lightbox } from './Lightbox';
import { date, today } from './format';
import { safeUrl } from './safeUrl';
import { Slideshow } from './Slideshow';
import { sortEvents } from './sortEvents';
import { PlaceMap, Testimonials, Word } from './Voices';

// formes de la maquette, dans l'ordre des photos (dimensions mobiles, puis ordinateur)
const arch = (vertical: string) => `${vertical} bg-clip-border`;
const shapes = [
  `aspect-[169/250] md:aspect-[370/480] ${arch('[border-radius:50%_50%_16px_16px/34%_34%_16px_16px] md:[border-radius:50%_50%_16px_16px/39%_39%_16px_16px]')} bg-secondary-subtle`,
  'mt-10 aspect-[169/190] md:aspect-[370/280] rounded-2xl bg-vitrine-sand',
  'aspect-[169/220] md:aspect-square rounded-2xl bg-brand-subtle',
  'aspect-square md:aspect-[370/260] rounded-2xl bg-pending-subtle',
  'aspect-square rounded-full bg-vitrine-tint',
  `aspect-[169/200] md:aspect-[370/330] ${arch('[border-radius:50%_50%_16px_16px/42%_42%_16px_16px] md:[border-radius:50%_50%_16px_16px/56%_56%_16px_16px]')} bg-vitrine-sand`,
];
// répartition des six formes : deux colonnes sur mobile, trois sur ordinateur
const mobileColumns = [[0, 3, 4], [1, 2, 5]];
const desktopColumns = [[0, 3], [1, 4], [2, 5]];

function Mosaic({ photos, columns, className, onOpen }: { photos: Photo[]; columns: number[][]; className: string; onOpen: (index: number) => void }) {
  const groups = Array.from({ length: Math.ceil(photos.length / 6) }, (_, i) => photos.slice(i * 6, i * 6 + 6));
  return (
    <div className={`flex-col gap-3 md:gap-5 ${className}`}>
      {groups.map((group, g) => (
        <div key={g} className="grid items-start gap-3 md:gap-5" style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }}>
          {columns.map((column, c) => (
            <ul key={c} className="flex flex-col gap-3 md:gap-5">
              {column.filter((i) => group[i]).map((i) => (
                <li key={group[i].id} className={`relative overflow-hidden ${shapes[i]}`}>
                  {group[i].image && <img src={group[i].image} alt={group[i].title} className="absolute inset-0 h-full w-full object-cover" />}
                  <span className={`absolute bottom-3 whitespace-nowrap rounded-full bg-raised px-3 py-1 text-xs ${i === 4 ? 'left-1/2 bottom-5 -translate-x-1/2' : 'left-3'}`}>{group[i].title}</span>
                  <button type="button" aria-label={`Agrandir ${group[i].title}`} className="absolute inset-0" onClick={() => onOpen(g * 6 + i)} />
                </li>
              ))}
            </ul>
          ))}
        </div>
      ))}
    </div>
  );
}

const sections = [['apropos', 'À propos'], ['philosophie', 'Philosophie'], ['horaires', 'Horaires'], ['galerie', 'Galerie'], ['contact', 'Contact']];
const wrap = 'mx-auto max-w-6xl px-5 py-16';
const title = 'font-display text-4xl font-light md:text-5xl';
const Eyebrow = ({ children }: { children: string }) => <p className="mb-4 text-[11px] font-semibold uppercase tracking-widest text-[#8a6a10]">{children}</p>;
const Stripes = () => <span aria-hidden="true" className="absolute inset-y-0 right-6 flex gap-1"><i className="w-1 bg-vitrine-gold" /><i className="w-1 bg-brand" /></span>;

// un problème sur les événements ne doit pas empêcher le reste du site de s'afficher
const fetchSite = async () => {
  const [c, photos, events] = await Promise.all([services.site.getContent(), services.site.listPhotos(), services.site.listEvents().catch((): ClubEvent[] => [])]);
  return { c, photos, events };
};

export function Vitrine() {
  const [data, setData] = useState<{ c: SiteContent; photos: Photo[]; events: ClubEvent[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const [menu, setMenu] = useState(false);
  const [filter, setFilter] = useState<Category | 'Toutes'>('Toutes');
  const [count, setCount] = useState(6);
  const [viewing, setViewing] = useState<number | null>(null);

  const load = useCallback(() => {
    setFailed(false);
    fetchSite().then(setData).catch(() => setFailed(true));
  }, []);
  useEffect(load, [load]);
  useEffect(() => subscribe(() => {
    fetchSite().then(setData).catch(() => {});
  }), []);

  if (failed) return <StateView title="Le site n’a pas pu être chargé." action={<Button onClick={load}>Réessayer</Button>} />;
  if (!data) return <StateView title="Chargement…" />;
  const { c, photos, events } = data;
  // images choisies pour l'accueil, sinon les dernières photos de la galerie
  const slides = c.hero.slides?.length ? c.hero.slides : photos.filter((p) => p.image).slice(0, 4).map((p) => p.image);
  const news = sortEvents(events, today()).slice(0, 6);
  const links = news.length ? [sections[0], ['actualites', 'Actualités'], ...sections.slice(1)] : sections;
  const shown = photos.filter((p) => filter === 'Toutes' || p.category === filter);
  const whatsapp = `https://wa.me/${c.contact.whatsapp.replace(/\D/g, '')}`;

  return (
    <div className="scroll-smooth bg-vitrine-page font-vitrine text-ink">
      <header className="sticky top-0 z-10 bg-vitrine-page/95 shadow-sm">
        <div className="relative h-1.5 bg-vitrine-deep"><Stripes /></div>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3">
          <a href="#accueil" className="flex items-center gap-2 font-display text-lg">
            <img src="/logo.png" alt="" width={36} height={36} /> Vovinam UGB
          </a>
          <button type="button" className="md:hidden" aria-expanded={menu} onClick={() => setMenu(!menu)}>Menu</button>
          <nav className={`${menu ? 'flex' : 'hidden'} w-full flex-col gap-3 text-sm md:flex md:w-auto md:flex-row md:items-center md:gap-6`}>
            <a href="#accueil" className="border-b-2 border-vitrine-gold font-semibold">Accueil</a>
            {links.map(([id, label]) => <a key={id} href={`#${id}`} onClick={() => setMenu(false)}>{label}</a>)}
            <Link to="/connexion" className="rounded-md bg-brand px-4 py-2 font-semibold text-white">Espace Membre</Link>
          </nav>
        </div>
      </header>

      {slides.length > 0 ? (
        <Slideshow images={slides}>
          <p className="text-xs uppercase tracking-widest text-white/80">{c.hero.badge}</p>
          <h1 className="mt-3 max-w-3xl font-display text-5xl font-light leading-tight md:text-7xl">{c.hero.title}</h1>
          <p className="mt-4 max-w-xl text-white/90">{c.hero.subtitle}</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <a className="rounded-md bg-brand px-5 py-3 text-center text-sm font-semibold text-white" href={safeUrl(c.hero.primaryLink)}>{c.hero.primaryLabel}</a>
            <a className="rounded-md border border-white/70 px-5 py-3 text-center text-sm font-semibold" href={safeUrl(c.hero.secondaryLink)}>{c.hero.secondaryLabel}</a>
          </div>
        </Slideshow>
      ) : (
        <section id="accueil" className={`${wrap} grid items-center gap-8 md:grid-cols-[3fr_2fr]`}>
          <div className="space-y-5">
            <p className="text-xs uppercase tracking-widest text-ink-soft">{c.hero.badge}</p>
            <h1 className="font-display text-6xl font-light leading-none md:text-8xl">
              <span className="block text-secondary">{c.hero.title.split(' ')[0]}</span>{c.hero.title.split(' ').slice(1).join(' ')}
            </h1>
            <p className="max-w-md text-ink-soft">{c.hero.subtitle}</p>
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <a className="text-center rounded-md bg-brand px-5 py-3 text-sm font-semibold text-white" href={safeUrl(c.hero.primaryLink)}>{c.hero.primaryLabel}</a>
              <a className="text-center rounded-md border border-line-strong px-5 py-3 text-sm font-semibold" href={safeUrl(c.hero.secondaryLink)}>{c.hero.secondaryLabel}</a>
            </div>
          </div>
          <img src={c.hero.image || '/logo.png'} alt="Logo du club" className="mx-auto w-full max-w-lg md:max-w-2xl h-auto" />
        </section>
      )}

      <div className="relative bg-vitrine-deep text-white">
        <Stripes />
        <dl className="mx-auto grid max-w-6xl grid-cols-3 divide-x divide-white/15 py-5 pl-5 pr-12 md:flex md:px-5">
          {c.stats.map((s) => (
            <div key={s.label} className="flex flex-col px-3 first:pl-0 md:flex-row md:items-baseline md:gap-3 md:pl-6 md:pr-10">
              <dt className="order-2 text-xs">{s.label}</dt><dd className="font-display text-3xl">{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <section id="apropos" className="bg-raised">
        <div className={wrap}>
          <div className="mx-auto max-w-2xl text-center"><Eyebrow>À propos</Eyebrow>
            <h2 className={title}>{c.about.title}</h2>
            <p className="mt-4 text-ink-soft">{c.about.text}</p>
          </div>
          <ul className="mt-10 grid gap-5 md:grid-cols-3">
            {c.about.pillars.map((p, i) => (
              <li key={`${p.title}-${i}`} className="rounded-xl border border-line bg-vitrine-page p-6 text-center shadow-sm">
                <span aria-hidden="true" className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-vitrine-deep font-display text-2xl text-vitrine-gold">{'I'.repeat(i + 1)}</span>
                <h3 className="font-display text-2xl">{p.title}</h3>
                <p className="mt-2 text-sm text-ink-soft">{p.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {news.length > 0 && (
        <section id="actualites" className={wrap}>
          <Eyebrow>Actualités</Eyebrow>
          <h2 className={title}>La vie du <span className="text-secondary">club</span></h2>
          <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {news.map((ev) => (
              <li key={ev.id} className="flex flex-col overflow-hidden rounded-xl border border-line bg-raised shadow-sm">
                {ev.images[0] ? <img src={ev.images[0]} alt="" loading="lazy" className="h-44 w-full object-cover" />
                  : <div className="flex h-44 items-center justify-center bg-vitrine-sand"><img src="/logo.png" alt="" className="h-24 w-24" /></div>}
                <div className="space-y-2 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#8a6a10]">{ev.date >= today() ? 'À venir · ' : ''}{date(ev.date)}</p>
                  <h3 className="font-display text-xl">{ev.title}</h3>
                  {ev.description && <p className="line-clamp-4 text-sm text-ink-soft">{ev.description}</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Word word={c.word} />

      <section id="philosophie" className="bg-vitrine-sand">
        <div className={wrap}>
          <div className="text-center">
            <Eyebrow>Philosophie</Eyebrow>
            <p aria-hidden="true" className="font-display text-6xl leading-none text-vitrine-gold">“</p>
            <blockquote className="font-display text-3xl font-light">{c.philosophy.quote}</blockquote>
          </div>
          <ol className="mt-14 grid grid-cols-2 gap-y-6 sm:grid-cols-5 lg:grid-cols-10">
            {c.philosophy.principles.map((p, i) => (
              <li key={i} className="border-l border-t border-line-strong/60 px-2 pt-3">
                <span className="font-display text-2xl text-vitrine-gold">{String(i + 1).padStart(2, '0')}</span>
                <p className="text-sm">{p}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="horaires" className="bg-vitrine-tint">
        <div className={wrap}>
          <Eyebrow>Horaires</Eyebrow>
          <h2 className={title}>Venez vous <span className="text-secondary">entraîner</span></h2>
          <ul className="mt-8 grid gap-y-8 md:grid-cols-3 md:divide-x md:divide-line-strong/60">
            {c.schedule.map((s, i) => (
              <li key={i} className="md:px-6 md:first:pl-0">
                <span aria-hidden="true" className="mb-4 block h-0.5 w-8 bg-brand" />
                <h3 className="font-display text-4xl font-light">{s.day}</h3>
                <p className="mt-2 font-semibold">{s.hours}</p><p className="text-sm text-ink-soft">{s.place}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="galerie" className={wrap}>
        <Eyebrow>Galerie</Eyebrow>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <h2 className={title}>Le club <span className="text-secondary">en images</span></h2>
          <div className="flex flex-wrap gap-2">
          {(['Toutes', ...categories] as const).map((name) => (
            <button key={name} type="button" aria-pressed={filter === name}
              className={`rounded-full border px-4 py-1 text-sm ${filter === name ? 'border-vitrine-deep bg-vitrine-deep text-white' : 'border-line-strong'}`}
              onClick={() => { setFilter(name); setCount(6); }}>{name}</button>
          ))}
          </div>
        </div>
        {shown.length === 0 ? <StateView title="Aucune photo pour le moment." /> : (
          <>
            <Mosaic photos={shown.slice(0, count)} columns={mobileColumns} className="flex md:hidden" onOpen={setViewing} />
            <Mosaic photos={shown.slice(0, count)} columns={desktopColumns} className="hidden md:flex" onOpen={setViewing} />
          </>
        )}
        {shown.length > count && <div className="mt-8 text-center"><Button className="w-full sm:w-auto" variant="outline" onClick={() => setCount(count + 6)}>Afficher plus de photos</Button></div>}
      </section>

      <Testimonials items={c.testimonials} />

      <section id="contact" className={`${wrap} grid gap-10 md:grid-cols-2`}>
        <div className="space-y-4">
          <div><Eyebrow>Contact</Eyebrow><h2 className="font-display text-5xl font-light md:text-7xl">Rejoignez-<span className="block text-secondary">nous</span></h2></div>
          <p className="max-w-xs text-ink-soft">Écrivez-nous sur WhatsApp pour une première séance ou toute question.</p>
          <a className="flex h-32 w-32 flex-col items-center justify-center rounded-full bg-brand p-3 text-center text-xs font-semibold text-white ring-4 ring-brand/20" href={whatsapp}><span aria-hidden="true" className="text-xl">↗</span>Contacter sur WhatsApp</a>
          <p className="text-sm text-ink-soft">{c.contact.phone} · {c.contact.email}<br />{c.contact.place}</p>
        </div>
        <div className="divide-y divide-line">
          {c.faq.map((f) => (
            <details key={f.question} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-lg">{f.question}<span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line-strong group-open:rotate-45">+</span></summary>
              <p className="pt-2 text-sm text-ink-soft">{f.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <PlaceMap place={c.contact.place} />

      {viewing !== null && viewing < shown.length && <Lightbox key={shown.length} photos={shown} start={viewing} onClose={() => setViewing(null)} />}

      <footer className="relative bg-vitrine-deep px-5 py-10 text-white">
        <Stripes />
        <div className="mx-auto max-w-6xl">
          <p className="flex items-center gap-3 font-display text-4xl font-light"><img src="/logo.png" alt="" width={44} height={44} />Vovinam <span className="text-vitrine-gold">UGB</span></p>
          <div className="mt-8 flex flex-wrap justify-between gap-3 border-t border-white/15 pt-4 text-xs text-white/80"><p>© Vovinam Viet Vo Dao Club UGB</p><p>{c.contact.place}</p></div>
        </div>
      </footer>
    </div>
  );
}
