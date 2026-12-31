import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Photo } from '../services/site.types';

/** P01 « Lightbox galerie » : photo agrandie, flèches et vignettes. */
export function Lightbox({ photos, start, onClose }: { photos: Photo[]; start: number; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(start);
  const photo = photos[index];
  const move = (step: number) => setIndex((i) => (i + step + photos.length) % photos.length);

  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  useEffect(() => { document.getElementById(`vignette-${index}`)?.scrollIntoView({ block: 'nearest', inline: 'center' }); }, [index]);
  const arrow = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-raised text-2xl';

  return (
    <dialog ref={ref} onClose={onClose} aria-label="Galerie"
      onKeyDown={(e) => { if (e.key === 'ArrowLeft') move(-1); if (e.key === 'ArrowRight') move(1); }}
      className="m-0 h-[100dvh] max-h-none w-screen max-w-none border-t-8 border-vitrine-deep bg-vitrine-sand p-0 font-vitrine text-ink">
      <div className="flex h-full flex-col gap-4 p-4 md:p-8">
        <div className="flex items-center justify-between gap-3">
          <p className="flex items-baseline gap-3"><span className="font-display text-2xl">Photo {index + 1} / {photos.length}</span><span className="text-xs text-ink-soft">{photo.category}</span></p>
          <button type="button" onClick={onClose} className="rounded-md border border-line-strong px-4 py-2 text-sm font-semibold">Fermer</button>
        </div>
        <div className="flex min-h-0 flex-1 items-center justify-center gap-2 md:gap-6">
          <button type="button" aria-label="Photo précédente" className={arrow} onClick={() => move(-1)}><ChevronLeft aria-hidden="true" /></button>
          <div className="flex h-full min-w-0 flex-1 items-center justify-center">
            <img src={photo.image || '/logo.png'} alt={photo.title} className="max-h-full max-w-full rounded-lg object-contain shadow-lg" />
          </div>
          <button type="button" aria-label="Photo suivante" className={arrow} onClick={() => move(1)}><ChevronRight aria-hidden="true" /></button>
        </div>
        <p className="text-center font-display text-lg">{photo.title}</p>
        <div className="flex gap-2 overflow-x-auto py-1">
          <div className="mx-auto flex gap-2">
            {photos.map((p, i) => (
              <button key={p.id} id={`vignette-${i}`} type="button" aria-label={`Photo ${i + 1}`} aria-current={i === index} onClick={() => setIndex(i)}
                className={`h-12 w-[72px] shrink-0 overflow-hidden rounded-md border-2 bg-vitrine-tint ${i === index ? 'border-secondary' : 'border-transparent'}`}>
                {p.image && <img src={p.image} alt="" loading="lazy" className="h-full w-full object-cover" />}
              </button>
            ))}
          </div>
        </div>
      </div>
    </dialog>
  );
}
