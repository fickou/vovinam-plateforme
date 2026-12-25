import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { access, type Area } from '../auth/permissions';
import { getScenario, services, setScenario } from '../services';
import type { Scenario } from '../services/mock';
import type { Role, User } from '../types';

type Link = { to: string; label: string; area?: Area };
const groups: { name: string; links: Link[] }[] = [
  { name: '', links: [{ to: '/app', label: 'Tableau de bord' }] },
  { name: 'Membres', links: [
    { to: '/app/membres', label: 'Membres', area: 'club' }, { to: '/app/grades', label: 'Passage de grade', area: 'grades' },
    { to: '/app/documents', label: 'Cartes & Documents', area: 'club' }] },
  { name: 'Finances', links: [
    { to: '/app/paiements', label: 'Paiements', area: 'finance' }, { to: '/app/cotisations', label: 'Cotisations', area: 'finance' },
    { to: '/app/depenses', label: 'Dépenses', area: 'finance' }, { to: '/app/bilan', label: 'Bilan Financier', area: 'finance' }] },
  { name: 'Organisation', links: [
    { to: '/app/saisons', label: 'Saisons', area: 'club' }, { to: '/app/bureau', label: 'Bureau', area: 'club' },
    { to: '/app/commandes', label: 'Commandes', area: 'orders' }] },
  { name: 'Rapports', links: [
    { to: '/app/rapports', label: 'Rapports', area: 'finance' }, { to: '/app/analytique', label: 'Analytique', area: 'finance' },
    { to: '/app/relances', label: 'Relances', area: 'finance' }] },
  { name: 'Administration', links: [
    { to: '/app/site', label: 'Site public', area: 'site' }, { to: '/app/utilisateurs', label: 'Utilisateurs', area: 'roles' },
    { to: '/app/parametres', label: 'Paramètres', area: 'roles' }] },
  { name: 'Mon compte', links: [{ to: '/app/mon-espace', label: 'Mon Espace' }, { to: '/app/profil', label: 'Mon Profil' }, { to: '/app/design', label: 'Design system' }] },
];
const roles: Role[] = ['super_admin', 'admin', 'treasurer', 'coach', 'member'];
const scenarios: Scenario[] = ['normal', 'empty', 'loading', 'error'];

export function AppLayout({ user, onUser }: { user: User; onUser: (u: User | null) => void }) {
  const [scenario, setLocal] = useState(getScenario());
  const [open, setOpen] = useState(false);
  const visible = groups
    .map((g) => ({ ...g, links: g.links.filter((l) => (l.to !== '/app' || user.role !== 'member') && (!l.area || access(user.role, l.area) !== 'none')) }))
    .filter((g) => g.links.length > 0);

  return (
    <div className="min-h-screen bg-app text-ink md:flex">
      <aside className="print:hidden bg-sidebar p-4 text-white md:min-h-screen md:w-60">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 font-display text-xl">
            <img src="/logo.png" alt="" width={40} height={40} />
            Vovinam UGB
          </span>
          <button type="button" className="md:hidden" aria-expanded={open} onClick={() => setOpen(!open)}>Menu</button>
        </div>
        <nav className={`${open ? 'flex' : 'hidden'} mt-6 flex-col gap-1 md:flex`}>
          {visible.map((g) => (
            <div key={g.name} className="flex flex-col gap-1">
              {g.name && <p className="mt-3 px-3 text-xs uppercase tracking-wider text-ink-muted">{g.name}</p>}
              {g.links.map((l) => (
                <NavLink key={l.to} to={l.to} end onClick={() => setOpen(false)}
                  className={({ isActive }) => `rounded-md px-3 py-2 text-sm ${isActive ? 'bg-white/10' : 'text-line-strong'}`}>
                  {l.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </aside>
      <div className="flex-1">
        <div className="print:hidden flex flex-wrap items-center gap-3 border-b border-line bg-sunken px-4 py-2 text-xs">
          <strong>Données fictives</strong>
          <label>Rôle{' '}
            <select className="rounded-sm border border-line-strong p-1" value={user.role}
              onChange={async (e) => onUser(await services.auth.switchRole(e.target.value as Role))}>
              {roles.map((r) => <option key={r}>{r}</option>)}
            </select>
          </label>
          <label>État{' '}
            <select className="rounded-sm border border-line-strong p-1" value={scenario}
              onChange={(e) => { const s = e.target.value as Scenario; setScenario(s); setLocal(s); }}>
              {scenarios.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <span className="ml-auto">{user.firstName} {user.lastName}</span>
          <button type="button" className="font-semibold underline"
            onClick={async () => { await services.auth.signOut(); onUser(null); }}>
            Se déconnecter
          </button>
        </div>
        <main className="p-4 md:p-8"><Outlet key={`${scenario}-${user.role}`} /></main>
      </div>
    </div>
  );
}
