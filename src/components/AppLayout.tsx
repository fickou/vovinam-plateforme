import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { access, type Area } from '../auth/permissions';
import { getScenario, services, setScenario } from '../services';
import type { Scenario } from '../services/mock';
import type { Role, User } from '../types';

const links: { to: string; label: string; area?: Area }[] = [
  { to: '/app', label: 'Tableau de bord' },
  { to: '/app/membres', label: 'Membres', area: 'club' },
  { to: '/app/saisons', label: 'Saisons', area: 'club' },
  { to: '/app/bureau', label: 'Bureau', area: 'club' },
  { to: '/app/grades', label: 'Passage de grade', area: 'grades' },
  { to: '/app/documents', label: 'Cartes & Documents', area: 'club' },
  { to: '/app/commandes', label: 'Commandes', area: 'orders' },
  { to: '/app/paiements', label: 'Paiements', area: 'finance' },
  { to: '/app/cotisations', label: 'Cotisations', area: 'finance' },
  { to: '/app/depenses', label: 'Dépenses', area: 'finance' },
  { to: '/app/bilan', label: 'Bilan', area: 'finance' },
  { to: '/app/relances', label: 'Relances', area: 'finance' },
  { to: '/app/mon-espace', label: 'Mon Espace' },
  { to: '/app/profil', label: 'Mon Profil' },
  { to: '/app/site', label: 'Site public', area: 'site' },
  { to: '/app/design', label: 'Design system' },
];
const roles: Role[] = ['super_admin', 'admin', 'treasurer', 'coach', 'member'];
const scenarios: Scenario[] = ['normal', 'empty', 'loading', 'error'];

export function AppLayout({ user, onUser }: { user: User; onUser: (u: User | null) => void }) {
  const [scenario, setLocal] = useState(getScenario());
  const [open, setOpen] = useState(false);
  const visible = links.filter((l) => !l.area || access(user.role, l.area) !== 'none');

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
          {visible.map((l) => (
            <NavLink key={l.to} to={l.to} end onClick={() => setOpen(false)}
              className={({ isActive }) => `rounded-md px-3 py-2 text-sm ${isActive ? 'bg-white/10' : 'text-line-strong'}`}>
              {l.label}
            </NavLink>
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
