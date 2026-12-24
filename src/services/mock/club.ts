import type { Member, Role, User } from '../../types';
import type { BoardPost, BoardService, MeService, MemberService, Profile, Season, SeasonService } from '../club.types';
import type { Scenario } from '.';

const person = (id: number, firstName: string, lastName: string, grade: string, status: Member['status'] = 'active'): Member => ({
  id: String(id), memberNumber: `2026${String(id).padStart(4, '0')}`, firstName, lastName, grade, status,
  phone: `77 000 00 0${id}`, guardianPhone: '', email: '', birthDate: '', joinedOn: '2026-10-10',
});
const season = (id: string, year: number, active: boolean): Season => ({
  id, name: `${year}-${year + 1}`, start: `${year}-12-01`, end: `${year + 1}-07-31`,
  registrationFee: 2000, monthlyFee: 1000, annualTotal: 10000, active,
});
const fail = (message: string): never => { throw { code: 'rule', message }; };

export function createMockClub(scenario: () => Scenario, delay: number, user: () => User | null) {
  let members: Member[] = [
    person(1, 'Awa', 'Diop', 'Bleue'), person(2, 'Moussa', 'Sow', 'Jaune'), person(3, 'Fatou', 'Ndiaye', 'Bleue', 'new'),
    person(4, 'Ibrahima', 'Kane', 'Rouge'), person(5, 'Pape', 'Mbaye', 'Bleue'), person(6, 'Khady', 'Lo', 'Jaune', 'former'),
  ];
  let seasons = [season('s2', 2026, true), season('s1', 2025, false)];
  let posts: BoardPost[] = [{ id: 'b1', seasonId: 's2', memberId: '2', position: 'Président' }];
  const profiles = new Map<Role, Profile>();
  let next = 100;

  const wait = () => new Promise<void>((r) => setTimeout(r, delay));
  async function read<T>(data: T, empty: T): Promise<T> {
    const s = scenario();
    if (s === 'loading') return new Promise<T>(() => {});
    await wait();
    if (s === 'error') throw { code: 'mock_error', message: 'Erreur simulée' };
    return structuredClone(s === 'empty' ? empty : data);
  }

  const memberService: MemberService = {
    list: () => read(members, []),
    save: async (data, id) => {
      if (id) members = members.map((m) => (m.id === id ? { ...m, ...data } : m));
      else {
        const n = next++;
        members = [...members, { ...data, id: String(n), memberNumber: `2026${String(n).padStart(4, '0')}` }];
      }
    },
    remove: async (id) => {
      if (posts.some((p) => p.memberId === id)) fail('Ce membre siège au bureau : retirez-le d’abord.');
      members = members.filter((m) => m.id !== id);
    },
  };
  const seasonService: SeasonService = {
    list: () => read(seasons, []),
    create: async (data) => {
      if (seasons.some((s) => s.name === data.name)) fail('Cette saison existe déjà.');
      if (data.active) seasons = seasons.map((s) => ({ ...s, active: false }));
      seasons = [{ ...data, id: `s${next++}` }, ...seasons];
    },
    activate: async (id) => { seasons = seasons.map((s) => ({ ...s, active: s.id === id })); },
    remove: async (id) => {
      if (seasons.find((s) => s.id === id)?.active) fail('La saison active ne peut pas être supprimée.');
      if (posts.some((p) => p.seasonId === id)) fail('Cette saison a un bureau enregistré.');
      seasons = seasons.filter((s) => s.id !== id);
    },
  };
  const boardService: BoardService = {
    list: () => read(posts, []),
    nominate: async (post) => {
      const same = posts.filter((p) => p.seasonId === post.seasonId);
      if (same.some((p) => p.memberId === post.memberId)) fail('Ce membre a déjà un poste cette saison.');
      if (same.some((p) => p.position === post.position)) fail('Ce poste est déjà occupé.');
      posts = [...posts, { ...post, id: `b${next++}` }];
    },
    remove: async (id) => { posts = posts.filter((p) => p.id !== id); },
  };
  const current = () => user() ?? fail('Connexion requise');
  const me: MeService = {
    profile: async () => {
      const u = current();
      return read(profiles.get(u.role) ?? { firstName: u.firstName, lastName: u.lastName, email: `${u.role}@demo.sn`, phone: '', birthDate: '', photo: '' }, {
        firstName: '', lastName: '', email: `${u.role}@demo.sn`, phone: '', birthDate: '', photo: '',
      });
    },
    saveProfile: async (p) => { await wait(); profiles.set(current().role, structuredClone(p)); },
    space: async () => {
      // en démo, seul le compte « member » est relié à une fiche
      const member = current().role === 'member' ? members.find((m) => m.id === '5') ?? null : null;
      const active = seasons.find((s) => s.active) ?? null;
      return read({
        member, season: active,
        payments: member ? [
          { id: 'p1', type: 'registration' as const, amount: 2000, status: 'validated' as const },
          { id: 'p2', type: 'monthly' as const, month: 12, amount: 1000, status: 'validated' as const },
          { id: 'p3', type: 'monthly' as const, month: 1, amount: 1000, status: 'pending' as const },
        ] : [],
      }, { member: null, season: active, payments: [] });
    },
  };
  return { members: memberService, seasons: seasonService, board: boardService, me };
}
