import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Plus } from 'lucide-react';

export function Button({ variant = 'primary', className = '', ...props }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'outline' }) {
  const style = variant === 'primary'
    ? 'border border-brand bg-brand text-white hover:bg-brand-strong'
    : 'border border-line-strong/70 bg-raised text-ink hover:bg-sunken';
  return <button type="button" className={`inline-flex h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold disabled:opacity-50 ${style} ${className}`} {...props} />;
}

export const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) =>
  <div className={`rounded-lg border border-line bg-raised p-5 ${className}`}>{children}</div>;

/** Sur mobile, le titre est dans la barre du haut, et l'action principale y devient « + ». */
export function PageHeader({ title, subtitle, add, children }:
  { title: string; subtitle?: string; add?: { label: string; onClick: () => void }; children?: ReactNode }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => setSlot(document.getElementById('topbar-action')), []);
  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="max-lg:sr-only">
        <h1>{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink-soft">{subtitle}</p>}
      </div>
      <div className="flex w-full flex-wrap items-center gap-3 lg:w-auto print:hidden max-sm:[&>*]:flex-1">
        {children}
        {add && <Button className={slot ? 'max-lg:!hidden' : ''} onClick={add.onClick}>{add.label}</Button>}
      </div>
      {add && slot && createPortal(<button type="button" aria-label={add.label} onClick={add.onClick}><Plus /></button>, slot)}
    </header>
  );
}

export const Stat = ({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) => (
  <Card>
    <p className="text-xs text-ink-muted">{label}</p>
    <p className="mt-2 font-mono text-xl font-bold leading-tight lg:text-[28px]">{value}</p>
    {hint && <p className="mt-2 text-xs text-ink-soft">{hint}</p>}
  </Card>
);

const tones = {
  success: 'bg-success-subtle text-success', pending: 'bg-pending-subtle text-pending',
  danger: 'bg-danger-subtle text-danger', info: 'bg-secondary-subtle text-secondary',
  neutral: 'bg-sunken text-ink-soft',
};
export const Badge = ({ tone, children }: { tone: keyof typeof tones; children: ReactNode }) => (
  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${tones[tone]}`}>
    <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />{children}
  </span>
);

export function StateView({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <Card>
      <div role="status" className="flex flex-col items-center gap-3 py-10 text-center text-ink-soft">
        <p>{title}</p>
        {action}
      </div>
    </Card>
  );
}
