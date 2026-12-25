import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function Modal({ title, subtitle, onClose, children }: { title: string; subtitle?: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={onClose} aria-label={title} className="w-[calc(100%-2rem)] max-w-xl rounded-xl p-0 text-ink shadow-xl backdrop:bg-ink/50 max-sm:mb-0 max-sm:min-h-[90dvh] max-sm:max-w-full max-sm:w-full max-sm:rounded-b-none">
      <div className="flex items-start justify-between gap-3 px-6 pt-6">
        <div>
          <h2 className="text-lg font-bold">{title}</h2>
          {subtitle && <p className="mt-1 text-sm text-ink-soft">{subtitle}</p>}
        </div>
        <button type="button" aria-label="Fermer" onClick={onClose}><X size={20} /></button>
      </div>
      <div className="p-6">{children}</div>
    </dialog>
  );
}

export const ModalFooter = ({ children }: { children: ReactNode }) =>
  <div className="-mx-6 -mb-6 mt-2 flex justify-end gap-3 border-t border-line px-6 py-4 max-sm:[&>*]:flex-1">{children}</div>;

export const inputClass = 'field mt-1.5 w-full font-normal';
export const Label = ({ text, children }: { text: string; children: ReactNode }) =>
  <label className="block text-xs font-medium text-ink-soft">{text}{children}</label>;
export const Alert = ({ text }: { text: string }) =>
  text ? <p role="alert" className="rounded-md bg-danger-subtle p-3 text-sm text-danger">{text}</p> : null;
