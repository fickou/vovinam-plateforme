import { useEffect, useRef, type ReactNode } from 'react';

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={onClose} aria-label={title} className="w-full max-w-lg rounded-xl p-5 text-ink backdrop:bg-black/50">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-bold">{title}</h2>
        <button type="button" aria-label="Fermer" onClick={onClose}>✕</button>
      </div>
      {children}
    </dialog>
  );
}

export const inputClass = 'mt-1 w-full rounded-md border border-line bg-raised px-3 py-2 text-sm font-normal';
export const Label = ({ text, children }: { text: string; children: ReactNode }) =>
  <label className="block text-sm font-semibold">{text}{children}</label>;
export const Alert = ({ text }: { text: string }) =>
  text ? <p role="alert" className="rounded-md bg-danger-subtle p-3 text-sm text-danger">{text}</p> : null;
