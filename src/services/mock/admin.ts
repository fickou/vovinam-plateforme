import { assignableRoles } from '../../auth/roles';
import type { AccessRequest, User } from '../../types';
import type { Account, PendingRequest, Settings, SettingsService, UserService } from '../admin.types';
import type { Scenario } from '.';

export function createMockAdmin(scenario: () => Scenario, delay: number, user: () => User | null) {
  let next = 100;
  const account = (id: string, firstName: string, lastName: string, role: Account['role']): Account =>
    ({ id, firstName, lastName, role, email: `${role}@demo.sn`, createdAt: '2025-09-01' });
  let accounts: Account[] = [
    account('super_admin', 'Sira', 'Ba', 'super_admin'), account('admin', 'Moussa', 'Sow', 'admin'),
    account('treasurer', 'Awa', 'Diop', 'treasurer'), account('coach', 'Fatou', 'Ndiaye', 'coach'), account('member', 'Pape', 'Mbaye', 'member'),
  ];
  let requests: PendingRequest[] = [{ id: 'r1', firstName: 'Khady', lastName: 'Lo', email: 'khady@exemple.sn', phone: '77 000 00 06' }];
  let settings: Settings = { clubName: 'Vovinam Viet Vo Dao Club UGB', currency: 'FCFA', email: 'contact@exemple.sn', phone: '77 000 00 00', waveHolder: 'Titulaire (démo)', waveNumber: '77 000 00 00', waveQr: '' };

  const fail = (message: string): never => { throw { code: 'rule', message }; };
  async function read<T>(data: T, empty: T): Promise<T> {
    const s = scenario();
    if (s === 'loading') return new Promise<T>(() => {});
    await new Promise<void>((r) => setTimeout(r, delay));
    if (s === 'error') throw { code: 'mock_error', message: 'Erreur simulée' };
    return structuredClone(s === 'empty' ? empty : data);
  }
  const allowed = () => { const u = user(); return u ? assignableRoles(u.role) : []; };
  const exists = (email: string) => accounts.some((a) => a.email.toLowerCase() === email.toLowerCase());

  const users: UserService = {
    accounts: () => read(accounts, []),
    requests: () => read(requests, []),
    create: async (data) => {
      if (!allowed().includes(data.role)) fail('Vous ne pouvez pas attribuer ce rôle.');
      if (exists(data.email)) fail('Un compte existe déjà avec cet email.');
      accounts = [...accounts, { ...data, id: `u${next++}`, createdAt: '2026-12-24' }];
    },
    changeRole: async (id, role) => {
      const target = accounts.find((a) => a.id === id);
      const roles = allowed();
      if (!target || id === user()?.id || !roles.includes(target.role) || !roles.includes(role)) fail('Action non autorisée.');
      accounts = accounts.map((a) => (a.id === id ? { ...a, role } : a));
    },
    resendInvite: async () => {},
    approve: async (id) => {
      const r = requests.find((x) => x.id === id);
      if (!allowed().length || !r) return fail('Demande introuvable.');
      if (exists(r.email)) fail('Un compte existe déjà avec cet email.');
      accounts = [...accounts, { id: `u${next++}`, firstName: r.firstName, lastName: r.lastName, email: r.email, role: 'member', createdAt: '2026-12-24' }];
      requests = requests.filter((x) => x.id !== id);
      return undefined;
    },
    reject: async (id) => {
      if (!allowed().length) fail('Action non autorisée.');
      requests = requests.filter((x) => x.id !== id);
    },
  };
  const settingsService: SettingsService = {
    get: () => read(settings, settings),
    save: async (s) => { settings = structuredClone(s); },
  };
  return {
    users, settings: settingsService,
    addRequest: (r: AccessRequest) => { requests = [...requests.filter((x) => x.email.toLowerCase() !== r.email.toLowerCase()), { ...r, id: `r${next++}` }]; },
  };
}
