import type { InputHTMLAttributes, ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';

export function AuthLayout({ title, intro, tabs, children }:
  { title: ReactNode; intro: string; tabs?: boolean; children: ReactNode }) {
  const tab = ({ isActive }: { isActive: boolean }) =>
    `border-b-2 pb-2 ${isActive ? 'border-brand font-semibold' : 'border-transparent text-ink-soft'}`;
  return (
    <div className="relative min-h-screen border-t-8 border-vitrine-deep bg-vitrine-page font-vitrine text-ink md:grid md:grid-cols-[4fr_5fr]">
      <span aria-hidden="true" className="absolute -top-2 right-6 flex h-2 gap-1"><i className="w-1 bg-vitrine-gold" /><i className="w-1 bg-brand" /></span>
      <aside className="flex flex-col gap-6 overflow-hidden bg-vitrine-sand p-6 md:p-12">
        <p className="flex items-center gap-2 font-display text-xl">
          <img src="/logo.png" alt="" width={40} height={40} /> Vovinam UGB
        </p>
        <p className="font-display text-4xl font-light md:text-6xl">Espace <span className="text-secondary">Membre</span></p>
        <p className="max-w-sm text-ink-soft">Suivez vos cotisations, ou demandez un accès au club.</p>
        <img src="/logo.png" alt="" className="-mb-40 mt-auto hidden w-full max-w-md md:block" />
      </aside>
      <main className="mx-auto flex w-full max-w-md flex-col justify-center gap-4 p-6">
        <h1 className="font-display text-4xl font-light">{title}</h1>
        <p className="text-sm text-ink-soft">{intro}</p>
        {tabs && (
          <nav className="flex gap-6 border-b border-line text-sm">
            <NavLink to="/connexion" className={tab}>Se connecter</NavLink>
            <NavLink to="/demande-acces" className={tab}>Demander un accès</NavLink>
          </nav>
        )}
        {children}
        <Link to="/" className="text-center text-sm text-ink-soft">← Retour à l’accueil</Link>
      </main>
    </div>
  );
}

export function Field({ label, error, hint, ...props }:
  InputHTMLAttributes<HTMLInputElement> & { label: string; name: string; error?: string; hint?: string }) {
  const help = `${props.name}-help`;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={props.name} className="text-sm font-semibold">{label}</label>
      <input id={props.name} aria-invalid={!!error} aria-describedby={help}
        className={`rounded-md border bg-raised px-3 py-3 text-sm ${error ? 'border-danger' : 'border-line'}`} {...props} />
      <span id={help} className={`text-xs ${error ? 'text-danger' : 'text-ink-muted'}`}>{error ?? hint}</span>
    </div>
  );
}
