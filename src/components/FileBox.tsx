import { useState } from 'react';
import { readImage } from '../pages/readImage';

/** Zone de dépôt en pointillés avec aperçu (maquette : images du CMS et QR Wave). */
export function FileBox({ title, hint, button, image, onImage }:
  { title: string; hint: string; button: string; image: string; onImage: (data: string) => void }) {
  const [error, setError] = useState('');
  const load = async (file?: File) => {
    if (!file) return;
    try { onImage(await readImage(file)); setError(''); } catch (err) { setError((err as Error).message); }
  };
  return (
    <div>
      <div className="flex flex-wrap items-center gap-4 rounded-md border border-dashed border-line-strong p-3"
        onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); load(e.dataTransfer.files[0]); }}>
        {image ? <img src={image} alt="" className="h-14 w-14 rounded-sm object-contain" />
          : <span className="flex h-14 w-14 items-center justify-center rounded-sm bg-sunken text-xs text-ink-muted">Image</span>}
        <div className="flex-1"><p className="text-sm font-semibold">{title}</p><p className="text-xs text-ink-muted">{hint}</p></div>
        <label className="cursor-pointer rounded-md border border-line-strong/70 px-4 py-2 text-sm font-semibold focus-within:ring-2">
          {button}<input type="file" accept="image/png,image/jpeg" className="sr-only" onChange={(e) => load(e.target.files?.[0])} />
        </label>
      </div>
      {error && <p role="alert" className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}
