import type { ButtonHTMLAttributes, ReactNode } from 'react';

export function Button({ variant = 'primary', className = '', ...props }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'outline' }) {
  const style = variant === 'primary'
    ? 'bg-brand text-white hover:bg-brand-strong'
    : 'border border-line-strong bg-raised text-ink hover:bg-sunken';
  return <button type="button" className={`rounded-md px-4 py-2 text-sm font-semibold disabled:opacity-50 ${style} ${className}`} {...props} />;
}

export const Card = ({ children }: { children: ReactNode }) =>
  <div className="rounded-lg border border-line bg-raised p-4">{children}</div>;

const tones = {
  success: 'bg-success-subtle text-success', pending: 'bg-pending-subtle text-pending',
  danger: 'bg-danger-subtle text-danger', info: 'bg-secondary-subtle text-secondary',
};
export const Badge = ({ tone, children }: { tone: keyof typeof tones; children: ReactNode }) =>
  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;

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
