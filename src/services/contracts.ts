import type { Member, Role, User } from '../types';

/** Contrats communs aux données fictives et, plus tard, à Supabase. */
export interface AuthService {
  currentUser(): Promise<User>;
  switchRole(role: Role): Promise<User>; // mode mock uniquement
}

export interface MemberService {
  list(): Promise<Member[]>;
}

export interface Services { auth: AuthService; members: MemberService }
