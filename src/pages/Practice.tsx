import type { SiteContent } from '../services/site.types';
import { pairs } from './documentTemplates';
import { nextSlot } from './weekday';

/** Devise en grand, puis les principes en cartes numérotées. « Nom : explication » met le nom en valeur. */
export function Philosophy({ philosophy }: { philosophy: SiteContent['philosophy'] }) {
  const principles = pairs(philosophy.principles.join('\n'));
  return (
    <section id="philosophie" className="bg-vitrine-deep text-white">
      <div className="mx-auto max-w-6xl px-5 py-20">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-vitrine-gold">Philosophie</p>
          <blockquote className="mt-4 font-display text-4xl font-light leading-tight md:text-5xl">« {philosophy.quote} »</blockquote>
          <span aria-hidden="true" className="mx-auto mt-6 block h-1 w-16 bg-vitrine-gold" />
        </div>
        <ol className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {principles.map(([name, text], i) => (
            <li key={i} className="flex items-start gap-4 rounded-xl border border-white/15 bg-white/5 p-4 lg:flex-col lg:gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-vitrine-gold font-display text-lg text-vitrine-deep">{i + 1}</span>
              <span className="self-center lg:self-start">
                <strong className="block text-sm">{name}</strong>
                {text && <span className="mt-1 block text-xs text-white/75">{text}</span>}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** Une carte par séance ; la prochaine est mise en avant. */
export function Schedule({ slots }: { slots: SiteContent['schedule'] }) {
  const next = nextSlot(slots.map((s) => s.day), new Date().getDay());
  return (
    <section id="horaires" className="bg-vitrine-tint">
      <div className="mx-auto max-w-6xl px-5 py-20">
        <p className="text-center text-[11px] font-semibold uppercase tracking-widest text-[#8a6a10]">Horaires</p>
        <h2 className="mt-3 text-center font-display text-4xl font-light md:text-5xl">Venez vous <span className="text-secondary">entraîner</span></h2>
        <ul className="mt-10 grid gap-5 md:grid-cols-3">
          {slots.map((s, i) => {
            const isNext = i === next.index;
            return (
              <li key={i} className={`overflow-hidden rounded-xl bg-raised text-center shadow-sm ${isNext ? 'ring-2 ring-brand' : 'border border-line'}`}>
                <h3 className={`py-4 font-display text-3xl font-light text-white ${isNext ? 'bg-brand' : 'bg-vitrine-deep'}`}>{s.day}</h3>
                <div className="space-y-2 p-6">
                  {isNext && <p className="text-xs font-semibold uppercase tracking-wider text-brand">{next.today ? 'Aujourd’hui' : 'Prochaine séance'}</p>}
                  <p className="font-display text-2xl">{s.hours}</p>
                  <p className="text-sm text-ink-soft">{s.place}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
