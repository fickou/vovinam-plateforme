import { useEffect, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/** Grand diaporama d'accueil. S'arrête au survol, au clavier, et si l'appareil demande moins d'animations. */
export function Slideshow({ images, children }: { images: string[]; children: ReactNode }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const current = index % images.length;
  const move = (step: number) => setIndex((current + step + images.length) % images.length);

  useEffect(() => {
    if (paused || images.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setTimeout(() => setIndex(current + 1), 6000);
    return () => clearTimeout(timer);
  }, [current, paused, images.length]);

  const arrow = 'absolute top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/20 text-2xl text-white hover:bg-white/35 md:flex';
  return (
    <section id="accueil" aria-roledescription="diaporama" className="relative flex min-h-[75vh] items-end overflow-hidden bg-vitrine-deep"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      {images.map((src, i) => (
        <img key={src} src={src} alt="" aria-hidden="true" loading={i === 0 ? 'eager' : 'lazy'}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${i === current ? 'opacity-100' : 'opacity-0'}`} />
      ))}
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/10" />
      <div className="relative mx-auto w-full max-w-6xl px-5 pb-16 pt-24 text-white md:px-16">{children}</div>
      {images.length > 1 && (
        <>
          <button type="button" aria-label="Image précédente" className={`${arrow} left-3`} onClick={() => move(-1)}><ChevronLeft aria-hidden="true" /></button>
          <button type="button" aria-label="Image suivante" className={`${arrow} right-3`} onClick={() => move(1)}><ChevronRight aria-hidden="true" /></button>
          <div className="absolute bottom-5 left-0 right-0 flex justify-center gap-2">
            {images.map((src, i) => <button key={src} type="button" aria-label={`Image ${i + 1}`} aria-current={i === current}
              className={`h-2.5 rounded-full transition-all ${i === current ? 'w-7 bg-vitrine-gold' : 'w-2.5 bg-white/60'}`} onClick={() => setIndex(i)} />)}
          </div>
        </>
      )}
    </section>
  );
}
