import type { SiteService } from './site.types';
import type { AccessRequest, Member, Role, User } from '../types';

/** Contrats communs aux données fictives et, plus tard, à Supabase. */
export interface AuthService {
  currentUser(): Promise<User | null>;
  signIn(email: string, password: string): Promise<User>;
  signOut(): Promise<void>;
  requestAccess(request: AccessRequest): Promise<void>;
  setPassword(password: string): Promise<void>;
  switchRole(role: Role): Promise<User>; // mode mock uniquement
}

export interface MemberService {
  list(): Promise<Member[]>;
}

export interface Services { auth: AuthService; members: MemberService; site: SiteService }
