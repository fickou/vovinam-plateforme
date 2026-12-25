import type { ReactNode } from 'react';

export interface MobileItem { key: string; lead?: ReactNode; title: ReactNode; aside?: ReactNode; lines?: ReactNode[]; big?: ReactNode; actions?: ReactNode }

/** Cartes mobiles de la page 07 : titre, pastille à droite, détails, puis actions. */
export const MobileList = ({ items }: { items: MobileItem[] }) => (
  <ul className="space-y-3 sm:hidden">
    {items.map((it) => (
      <li key={it.key} className="flex gap-4 rounded-lg border border-line bg-raised p-4">
        {it.lead}
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-start justify-between gap-2"><div className="min-w-0 font-semibold">{it.title}</div>{it.aside}</div>
          {it.lines?.map((line, i) => <div key={i} className="text-xs text-ink-soft">{line}</div>)}
          {it.big && <div className="font-mono text-xl font-bold">{it.big}</div>}
          {it.actions && <div className="flex items-center justify-end gap-3 [&>.grow]:flex-1">{it.actions}</div>}
        </div>
      </li>
    ))}
  </ul>
);
