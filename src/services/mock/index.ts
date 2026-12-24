import type { Role, User } from '../../types';
import type { Services } from '../contracts';
import { createMockClub } from './club';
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
    ...createMockClub(scenario, delay, () => (role ? user(role) : null)),
    site: createMockSite(scenario, delay),
  };
}
