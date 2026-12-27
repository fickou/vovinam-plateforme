import type { SiteService } from './site.types';
import type { BoardService, MeService, MemberService, SeasonService } from './club.types';
import type { CotisationService, OperationService, PaymentService, ReminderService } from './finance.types';
import type { OrderService } from './orders.types';
import type { SettingsService, UserService } from './admin.types';
import type { AccessRequest, Role, User } from '../types';

/** Contrats communs aux données fictives et, plus tard, à Supabase. */
export interface AuthService {
  currentUser(): Promise<User | null>;
  signIn(email: string, password: string): Promise<User>;
  signOut(): Promise<void>;
  requestAccess(request: AccessRequest): Promise<void>;
  setPassword(password: string): Promise<void>;
  resetPassword(email: string): Promise<void>;
  switchRole(role: Role): Promise<User>; // mode mock uniquement
}

export interface Services { auth: AuthService; members: MemberService; seasons: SeasonService; board: BoardService; me: MeService; site: SiteService;
  payments: PaymentService; operations: OperationService; cotisations: CotisationService; reminders: ReminderService; orders: OrderService; users: UserService; settings: SettingsService;
}
