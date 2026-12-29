import { useEffect, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { pageOf } from './pageOf';

const button = 'rounded-md border border-line-strong/70 bg-raised px-4 py-2 text-sm font-semibold disabled:opacity-40';

/** `resetKey` (recherche, filtre, onglet) : quand il change, on revient à la page 1. */
export function Paginated<T>({ items, resetKey = '', size = 20, children }:
  { items: T[]; resetKey?: string; size?: number; children: (rows: T[]) => ReactNode }) {
  const [state, setState] = useState({ page: 1, key: resetKey });
  const [printing, setPrinting] = useState(false);
  const { current, pages, rows } = pageOf(items, state.key === resetKey ? state.page : 1, size);
  const go = (page: number) => setState({ page, key: resetKey });

  // à l'impression, on remet la liste entière
  useEffect(() => {
    const before = () => flushSync(() => setPrinting(true));
    const after = () => setPrinting(false);
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => { window.removeEventListener('beforeprint', before); window.removeEventListener('afterprint', after); };
  }, []);

  return (
    <div className="space-y-3">
      <div>{children(printing ? items : rows)}</div>
      {pages > 1 && !printing && (
        <nav aria-label="Pagination" className="flex items-center justify-between gap-3 print:hidden">
          <button type="button" className={button} disabled={current === 1} onClick={() => go(current - 1)}>Précédent</button>
          <span className="text-sm text-ink-soft" aria-live="polite">Page {current} sur {pages} · {items.length} au total</span>
          <button type="button" className={button} disabled={current === pages} onClick={() => go(current + 1)}>Suivant</button>
        </nav>
      )}
    </div>
  );
}
