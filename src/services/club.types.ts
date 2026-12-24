import type { Member } from '../types';

export interface Season { id: string; name: string; start: string; end: string; registrationFee: number; monthlyFee: number; annualTotal: number; active: boolean }
export const positions = ['Président', 'Vice-président', 'Secrétaire général', 'Trésorier', 'Responsable technique', 'Chargé de communication'] as const;
export interface BoardPost { id: string; seasonId: string; memberId: string; position: string }
export interface Profile { firstName: string; lastName: string; email: string; phone: string; birthDate: string; photo: string }
export interface Payment { id: string; type: 'registration' | 'monthly'; month?: number; amount: number; status: 'validated' | 'pending' }
export interface MySpaceData { member: Member | null; season: Season | null; payments: Payment[] }

export type NewMember = Omit<Member, 'id' | 'memberNumber'>;

export interface MemberService {
  list(): Promise<Member[]>;
  save(member: NewMember, id?: string): Promise<void>;
  remove(id: string): Promise<void>;
}
export interface SeasonService {
  list(): Promise<Season[]>;
  create(season: Omit<Season, 'id'>): Promise<void>;
  activate(id: string): Promise<void>;
  remove(id: string): Promise<void>;
}
export interface BoardService {
  list(): Promise<BoardPost[]>;
  nominate(post: Omit<BoardPost, 'id'>): Promise<void>;
  remove(id: string): Promise<void>;
}
export interface MeService {
  profile(): Promise<Profile>;
  saveProfile(profile: Profile): Promise<void>;
  space(): Promise<MySpaceData>;
}
