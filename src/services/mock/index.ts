import type { Member, Role, User } from '../../types';
import type { Services } from '../contracts';
import { createMockSite } from './site';

export type Scenario = 'normal' | 'empty' | 'loading' | 'error';

const names: Record<Role, [string, string]> = {
  super_admin: ['Sira', 'Ba'], admin: ['Moussa', 'Sow'], treasurer: ['Awa', 'Diop'],
  coach: ['Fatou', 'Ndiaye'], member: ['Pape', 'Mbaye'],
};

const members: Member[] = [
  { id: '1', memberNumber: '20260001', firstName: 'Awa', lastName: 'Diop', grade: 'Bleue', status: 'active' },
  { id: '2', memberNumber: '20260002', firstName: 'Moussa', lastName: 'Sow', grade: 'Jaune', status: 'active' },
  { id: '3', memberNumber: '20260003', firstName: 'Fatou', lastName: 'Ndiaye', grade: 'Bleue', status: 'new' },
];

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

  async function list<T>(data: T[]): Promise<T[]> {
    const s = scenario();
    if (s === 'loading') return new Promise<T[]>(() => {});
    await wait();
    if (s === 'error') throw { code: 'mock_error', message: 'Erreur simulée' };
    return s === 'empty' ? [] : structuredClone(data);
  }

  return {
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
      },
      setPassword: async () => { await wait(); },
      switchRole: async (next) => { save(next); return user(next); },
    },
    members: { list: () => list(members) },
    site: createMockSite(scenario, delay),
  };
}
