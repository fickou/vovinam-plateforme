import type { Member, Role, User } from '../../types';
import type { Services } from '../contracts';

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

export function createMockServices(scenario: () => Scenario, delay = 300): Services {
  let role: Role = 'admin';
  const user = (): User => ({ id: role, firstName: names[role][0], lastName: names[role][1], role });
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
      currentUser: async () => user(),
      switchRole: async (next) => { role = next; return user(); },
    },
    members: { list: () => list(members) },
  };
}
