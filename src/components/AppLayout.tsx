import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useTableLabels } from './useTableLabels';
import {
  Award, BarChart3, Bell, Calendar, Coins, CreditCard, FileText, Globe, Home, IdCard, Landmark, LayoutDashboard,
  LogOut, Menu, X, Network, Receipt, Settings, ShoppingBag, User as UserIcon, UserPlus, Users, type LucideIcon,
} from 'lucide-react';
import { access, type Area } from '../auth/permissions';
import { roleLabels } from '../auth/roles';
import { getScenario, isMock, services, setScenario } from '../services';
import type { Scenario } from '../services/mock';
import type { Role, User } from '../types';

type Item = { to: string; label: string; icon: LucideIcon; area?: Area };
const groups: { name: string; links: Item[] }[] = [
  { name: '', links: [{ to: '/app', label: 'Tableau de bord', icon: LayoutDashboard }] },
  { name: 'Membres', links: [
    { to: '/app/membres', label: 'Membres', icon: Users, area: 'club' }, { to: '/app/grades', label: 'Passage de Grade', icon: Award, area: 'grades' },
    { to: '/app/documents', label: 'Cartes & Documents', icon: IdCard, area: 'club' }] },
  { name: 'Finances', links: [
    { to: '/app/paiements', label: 'Paiements', icon: CreditCard, area: 'finance' }, { to: '/app/cotisations', label: 'Cotisations', icon: Coins, area: 'finance' },
    { to: '/app/depenses', label: 'Dépenses', icon: Receipt, area: 'finance' }, { to: '/app/bilan', label: 'Bilan Financier', icon: Landmark, area: 'finance' }] },
  { name: 'Organisation', links: [
    { to: '/app/saisons', label: 'Saisons', icon: Calendar, area: 'club' }, { to: '/app/bureau', label: 'Bureau', icon: Network, area: 'club' },
    { to: '/app/commandes', label: 'Commandes', icon: ShoppingBag, area: 'orders' }] },
  { name: 'Rapports', links: [
    { to: '/app/rapports', label: 'Rapports', icon: FileText, area: 'finance' }, { to: '/app/analytique', label: 'Analytique', icon: BarChart3, area: 'finance' },
    { to: '/app/relances', label: 'Relances', icon: Bell, area: 'finance' }] },
  { name: 'Admin', links: [
    { to: '/app/utilisateurs', label: 'Utilisateurs', icon: UserPlus, area: 'roles' }, { to: '/app/site', label: 'Site Public', icon: Globe, area: 'site' },
    { to: '/app/parametres', label: 'Paramètres', icon: Settings, area: 'roles' }] },
];
const account: Item[] = [{ to: '/app/mon-espace', label: 'Mon Espace', icon: Home }, { to: '/app/profil', label: 'Mon Profil', icon: UserIcon }];
const roles: Role[] = ['super_admin', 'admin', 'treasurer', 'coach', 'member'];
const scenarios: Scenario[] = ['normal', 'empty', 'loading', 'error'];

export function AppLayout({ user, onUser }: { user: User; onUser: (u: User | null) => void }) {
  const [scenario, setLocal] = useState(getScenario());
  const [open, setOpen] = useState(false);
  const main = useTableLabels<HTMLElement>();
  const { pathname } = useLocation();
  const pageName = [...groups.flatMap((g) => g.links), ...account].find((l) => l.to === pathname)?.label ?? 'Vovinam UGB';
  const visible = groups
    .map((g) => ({ ...g, links: g.links.filter((l) => (l.to !== '/app' || user.role !== 'member') && (!l.area || access(user.role, l.area) !== 'none')) }))
    .filter((g) => g.links.length > 0);

  const item = ({ to, label, icon: Icon }: Item) => (
    <NavLink key={to} to={to} end onClick={() => setOpen(false)}
      className={({ isActive }) => `flex items-center gap-3 rounded-md px-3 py-2 text-sm ${isActive ? 'bg-white/10 font-semibold text-white' : 'text-line-strong hover:bg-white/5'}`}>
      <Icon size={20} strokeWidth={1.6} aria-hidden="true" />{label}
    </NavLink>
  );

  return (
    <div className="min-h-screen lg:flex">
      <div className="sticky top-0 z-20 flex items-center gap-4 border-b border-line bg-raised px-4 py-3 lg:hidden print:hidden">
        <button type="button" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}><Menu /></button>
        <span className="flex-1 font-bold">{pageName}</span>
        <span id="topbar-action" />
      </div>
      {open && <button type="button" aria-label="Fermer le menu" className="fixed inset-0 z-30 bg-ink/50 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={`${open ? 'flex' : 'hidden'} flex-col bg-sidebar p-4 text-white max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:z-40 max-lg:w-[300px] max-lg:max-w-[85vw] max-lg:overflow-y-auto lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:overflow-y-auto print:hidden`}>
        <div className="mb-6 flex items-center justify-between px-3 pt-2">
          <p className="flex items-center gap-3 font-semibold"><img src="/logo.png" alt="" width={32} height={32} />Vovinam UGB</p>
          <button type="button" aria-label="Fermer le menu" className="lg:hidden" onClick={() => setOpen(false)}><X size={20} /></button>
        </div>
        <nav className="flex flex-col gap-0.5">
          {visible.map((g) => (
            <div key={g.name} className="flex flex-col gap-0.5">
              {g.name && <p className="px-3 pt-2 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">{g.name}</p>}
              {g.links.map(item)}
            </div>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-0.5 border-t border-white/10 pt-3">
          {account.map(item)}
          <div className="flex items-center gap-3 px-3 pt-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-semibold">{user.firstName[0]}{user.lastName[0]}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{user.firstName} {user.lastName}</p>
              <p className="text-xs text-line-strong">{roleLabels[user.role]}</p>
            </div>
            <button type="button" aria-label="Se déconnecter" title="Se déconnecter" onClick={async () => { await services.auth.signOut(); onUser(null); }}><LogOut size={18} /></button>
          </div>
        </div>
      </aside>
      <main ref={main} className="app-main min-w-0 flex-1 p-4 md:p-10">
        <div className="mx-auto max-w-[1100px]"><Outlet key={`${scenario}-${user.role}`} /></div>
      </main>
      {isMock && (
      <details className="fixed bottom-3 right-3 z-30 rounded-md border border-line bg-raised px-3 py-2 text-xs shadow-lg print:hidden">
        <summary className="cursor-pointer font-semibold">Démo</summary>
        <div className="mt-2 flex flex-col gap-2">
          <label>Rôle{' '}
            <select className="rounded-sm border border-line-strong p-1" value={user.role}
              onChange={async (e) => onUser(await services.auth.switchRole(e.target.value as Role))}>
              {roles.map((r) => <option key={r} value={r}>{roleLabels[r]}</option>)}
            </select>
          </label>
          <label>État{' '}
            <select className="rounded-sm border border-line-strong p-1" value={scenario}
              onChange={(e) => { const s = e.target.value as Scenario; setScenario(s); setLocal(s); }}>
              {scenarios.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
        </div>
      </details>
      )}
    </div>
  );
}
