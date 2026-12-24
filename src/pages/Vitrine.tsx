import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, StateView } from '../components/ui';
import { services } from '../services';
import { categories, type Category, type Photo, type SiteContent } from '../services/site.types';
import { safeUrl } from './safeUrl';

// formes de la maquette : arche, rectangle, cercle
const shapes = [
  'aspect-[3/4] rounded-t-full rounded-b-xl bg-secondary-subtle', 'aspect-[4/3] rounded-xl bg-vitrine-sand',
  'aspect-square rounded-xl bg-brand-subtle', 'aspect-[4/3] rounded-xl bg-pending-subtle',
  'aspect-square rounded-full bg-vitrine-tint', 'aspect-[3/4] rounded-t-full rounded-b-xl bg-vitrine-sand',
];
const sections = [['apropos', 'À propos'], ['philosophie', 'Philosophie'], ['horaires', 'Horaires'], ['galerie', 'Galerie'], ['contact', 'Contact']];
const wrap = 'mx-auto max-w-6xl px-5 py-16';
const title = 'font-display text-4xl font-light md:text-5xl';

export function Vitrine() {
  const [data, setData] = useState<{ c: SiteContent; photos: Photo[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const [menu, setMenu] = useState(false);
  const [filter, setFilter] = useState<Category | 'Toutes'>('Toutes');
  const [count, setCount] = useState(6);

  const load = useCallback(() => {
    setFailed(false);
    Promise.all([services.site.getContent(), services.site.listPhotos()])
      .then(([c, photos]) => setData({ c, photos }))
      .catch(() => setFailed(true));
  }, []);
  useEffect(load, [load]);

  if (failed) return <StateView title="Le site n’a pas pu être chargé." action={<Button onClick={load}>Réessayer</Button>} />;
  if (!data) return <StateView title="Chargement…" />;
  const { c, photos } = data;
  const shown = photos.filter((p) => filter === 'Toutes' || p.category === filter);
  const whatsapp = `https://wa.me/${c.contact.whatsapp.replace(/\D/g, '')}`;

  return (
    <div className="scroll-smooth bg-vitrine-page font-vitrine text-ink">
      <header className="sticky top-0 z-10 border-t-4 border-vitrine-deep bg-vitrine-page/95 shadow-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3">
          <a href="#accueil" className="flex items-center gap-2 font-display text-lg">
            <img src="/logo.png" alt="" width={36} height={36} /> Vovinam UGB
          </a>
          <button type="button" className="md:hidden" aria-expanded={menu} onClick={() => setMenu(!menu)}>Menu</button>
          <nav className={`${menu ? 'flex' : 'hidden'} w-full flex-col gap-3 text-sm md:flex md:w-auto md:flex-row md:items-center md:gap-6`}>
            {sections.map(([id, label]) => <a key={id} href={`#${id}`} onClick={() => setMenu(false)}>{label}</a>)}
            <Link to="/connexion" className="rounded-md bg-brand px-4 py-2 font-semibold text-white">Espace Membre</Link>
          </nav>
        </div>
      </header>

      <section id="accueil" className={`${wrap} grid items-center gap-8 md:grid-cols-[3fr_2fr]`}>
        <div className="space-y-5">
          <p className="text-xs uppercase tracking-widest text-ink-soft">{c.hero.badge}</p>
          <h1 className="font-display text-5xl font-light text-secondary md:text-8xl">{c.hero.title}</h1>
          <p className="max-w-md text-ink-soft">{c.hero.subtitle}</p>
          <div className="flex flex-wrap gap-3">
            <a className="rounded-md bg-brand px-5 py-3 text-sm font-semibold text-white" href={safeUrl(c.hero.primaryLink)}>{c.hero.primaryLabel}</a>
            <a className="rounded-md border border-line-strong px-5 py-3 text-sm font-semibold" href={safeUrl(c.hero.secondaryLink)}>{c.hero.secondaryLabel}</a>
          </div>
        </div>
        <img src={c.hero.image || '/logo.png'} alt="Logo du club" className="mx-auto w-full max-w-sm" />
      </section>

      <div className="bg-vitrine-deep text-white">
        <dl className="mx-auto flex max-w-6xl flex-wrap gap-10 px-5 py-5">
          {c.stats.map((s) => (
            <div key={s.label} className="flex items-baseline gap-2">
              <dt className="order-2 text-xs">{s.label}</dt><dd className="font-display text-3xl">{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <section id="apropos" className="bg-raised">
        <div className={`${wrap} grid gap-8 md:grid-cols-2`}>
          <div className="space-y-4"><h2 className={title}>{c.about.title}</h2><p className="text-ink-soft">{c.about.text}</p></div>
          <ol className="divide-y divide-line">
            {c.about.pillars.map((p, i) => (
              <li key={p.title} className="grid grid-cols-[2rem_1fr] gap-x-3 py-4">
                <span className="font-display text-2xl text-vitrine-gold">{'I'.repeat(i + 1)}</span>
                <div><h3 className="font-display text-xl">{p.title}</h3><p className="text-sm text-ink-soft">{p.text}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="philosophie" className="bg-vitrine-sand">
        <div className={wrap}>
          <blockquote className="text-center font-display text-3xl font-light">« {c.philosophy.quote} »</blockquote>
          <ol className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-5">
            {c.philosophy.principles.map((p, i) => (
              <li key={i} className="border-t border-line-strong pt-2">
                <span className="font-display text-2xl text-vitrine-gold">{String(i + 1).padStart(2, '0')}</span>
                <p className="text-sm">{p}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="horaires" className="bg-vitrine-tint">
        <div className={wrap}>
          <h2 className={title}>Venez vous <span className="text-secondary">entraîner</span></h2>
          <ul className="mt-8 grid gap-6 md:grid-cols-3">
            {c.schedule.map((s, i) => (
              <li key={i} className="border-t-2 border-brand pt-3">
                <h3 className="font-display text-4xl font-light">{s.day}</h3>
                <p className="mt-2 font-semibold">{s.hours}</p><p className="text-sm text-ink-soft">{s.place}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="galerie" className={wrap}>
        <h2 className={title}>Le club <span className="text-secondary">en images</span></h2>
        <div className="my-6 flex flex-wrap gap-2">
          {(['Toutes', ...categories] as const).map((name) => (
            <button key={name} type="button" aria-pressed={filter === name}
              className={`rounded-full border px-4 py-1 text-sm ${filter === name ? 'border-vitrine-deep bg-vitrine-deep text-white' : 'border-line-strong'}`}
              onClick={() => { setFilter(name); setCount(6); }}>{name}</button>
          ))}
        </div>
        {shown.length === 0 ? <StateView title="Aucune photo pour le moment." /> : (
          <ul className="gap-4 sm:columns-2 md:columns-3">
            {shown.slice(0, count).map((p, i) => (
              <li key={p.id} className={`relative mb-4 break-inside-avoid overflow-hidden ${shapes[i % shapes.length]}`}>
                {p.image && <img src={p.image} alt={p.title} className="h-full w-full object-cover" />}
                <span className="absolute bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-raised px-3 py-1 text-xs">{p.title}</span>
              </li>
            ))}
          </ul>
        )}
        {shown.length > count && <div className="mt-6 text-center"><Button variant="outline" onClick={() => setCount(count + 6)}>Afficher plus de photos</Button></div>}
      </section>

      <section id="contact" className={`${wrap} grid gap-10 md:grid-cols-2`}>
        <div className="space-y-4">
          <h2 className={title}>Rejoignez-nous</h2>
          <p className="text-ink-soft">Écrivez-nous sur WhatsApp pour une première séance ou toute question.</p>
          <a className="inline-block rounded-full bg-brand px-6 py-3 text-sm font-semibold text-white" href={whatsapp}>Contacter sur WhatsApp</a>
          <p className="text-sm text-ink-soft">{c.contact.phone} · {c.contact.email}<br />{c.contact.place}</p>
        </div>
        <div className="divide-y divide-line">
          {c.faq.map((f) => (
            <details key={f.question} className="py-4">
              <summary className="cursor-pointer font-semibold">{f.question}</summary>
              <p className="pt-2 text-sm text-ink-soft">{f.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="bg-vitrine-deep px-5 py-8 text-center text-sm text-white">© Vovinam Viet Vo Dao Club UGB · {c.contact.place}</footer>
    </div>
  );
}
