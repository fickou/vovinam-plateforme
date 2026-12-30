import type { Role, User } from '../../types';
import type { Services } from '../contracts';
import { createMockAdmin } from './admin';
import { createMockRecords } from './records';
import { createMockClub } from './club';
import { createMockFinance } from './finance';
import { createMockOrders } from './orders';
import { createMockSite } from './site';

export type Scenario = 'normal' | 'empty' | 'loading' | 'error';

const names: Record<Role, [string, string]> = {
  super_admin: ['Sira', 'Ba'], admin: ['Moussa', 'Sow'], treasurer: ['Awa', 'Diop'],
  coach: ['Fatou', 'Ndiaye'], member: ['Pape', 'Mbaye'],
};

export const DEMO_PASSWORD = 'demo1234';

export function createMockServices(scenario: () => Scenario, delay = 300): Services {
  const KEY = 'vovinam-mock-role';
  const roleList = Object.keys(names) as Role[];
  let role: Role | null = null;
  try {
    const saved = sessionStorage.getItem(KEY) as Role | null;
    if (saved && roleList.includes(saved)) role = saved;
  } catch { /* stockage indisponible */ }
  const save = (next: Role | null) => {
    role = next;
    try {
      if (next) sessionStorage.setItem(KEY, next); else sessionStorage.removeItem(KEY);
    } catch { /* stockage indisponible */ }
  };
  const user = (r: Role): User => ({ id: r, firstName: names[r][0], lastName: names[r][1], role: r });
  const wait = () => new Promise<void>((r) => setTimeout(r, delay));

  const club = createMockClub(scenario, delay, () => (role ? user(role) : null));
  const finance = createMockFinance(scenario, delay);
  const admin = createMockAdmin(scenario, delay, () => (role ? user(role) : null));
  const rule = (message: string) => { throw { code: 'rule', message }; };

  return {
    ...createMockRecords(),
    users: admin.users, settings: admin.settings,
    payments: finance.payments, operations: finance.operations, cotisations: finance.cotisations, reminders: finance.reminders,
    members: { ...club.members, remove: async (id) => { if (finance.hasMember(id)) rule('Ce membre a des paiements : passez-le au statut « Ancien ».'); await club.members.remove(id); } },
    seasons: { ...club.seasons, remove: async (id) => { if (finance.hasSeason(id)) rule('Cette saison a des écritures.'); await club.seasons.remove(id); } },
    board: club.board,
    me: {
      ...club.me,
      space: async () => {
        const data = await club.me.space();
        return { ...data, payments: data.member && data.season ? finance.paymentsFor(data.member.id, data.season.id) : [] };
      },
    },
    auth: {
      currentUser: async () => (role ? user(role) : null),
      signIn: async (email, password) => {
        await wait();
        const found = roleList.find((r) => `${r}@demo.sn` === email.trim().toLowerCase());
        if (!found || password !== DEMO_PASSWORD) {
          throw { code: 'invalid_credentials', message: 'Identifiants invalides. Vérifiez votre email et votre mot de passe.' };
        }
        save(found);
        return user(found);
      },
      signOut: async () => save(null),
      requestAccess: async (request) => {
        await wait();
        if (request.email.trim().toLowerCase() === 'erreur@demo.sn') {
          throw { code: 'mock_error', message: 'La demande n’a pas pu être envoyée. Réessayez.' };
        }
        if (request.email.trim().toLowerCase().endsWith('@demo.sn')) return 'exists';
        admin.addRequest(request);
        return 'received';
      },
      setPassword: async () => { await wait(); },
      resetPassword: async (email) => {
        await wait();
        if (email.trim().toLowerCase() === 'erreur@demo.sn') throw { code: 'mock_error', message: 'L’envoi a échoué. Réessayez.' };
      },
      switchRole: async (next) => { save(next); return user(next); },
    },
    site: createMockSite(scenario, delay),
    orders: createMockOrders(scenario, delay),
  };
}
