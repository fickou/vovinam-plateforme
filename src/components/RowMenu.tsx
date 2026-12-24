import { useEffect, useState } from 'react';

export interface MenuItem { label: string; onSelect: () => void; danger?: boolean }

/** Menu « ••• » en position fixe, pour ne pas être coupé par le défilement du tableau. */
export function RowMenu({ label, items }: { label: string; items: MenuItem[] }) {
  const [position, setPosition] = useState<{ top: number; right: number } | null>(null);

  useEffect(() => {
    if (!position) return;
    const close = () => setPosition(null);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('click', close);
    window.addEventListener('scroll', close, true);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('keydown', onKey);
    };
  }, [position]);

  return (
    <>
      <button type="button" aria-label={label} aria-haspopup="menu" aria-expanded={!!position} className="px-2 font-bold"
        onClick={(e) => {
          e.stopPropagation();
          const box = e.currentTarget.getBoundingClientRect();
          setPosition(position ? null : { top: box.bottom + 4, right: window.innerWidth - box.right });
        }}>•••</button>
      {position && (
        <div role="menu" style={position} className="fixed z-20 min-w-48 rounded-md border border-line bg-raised py-1 shadow-lg">
          {items.map((item) => (
            <button key={item.label} type="button" role="menuitem" onClick={item.onSelect}
              className={`block w-full px-4 py-2 text-left text-sm hover:bg-sunken ${item.danger ? 'text-danger' : ''}`}>{item.label}</button>
          ))}
        </div>
      )}
    </>
  );
}
