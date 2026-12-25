import type { AccessRequest, Role } from '../types';

export interface Account { id: string; firstName: string; lastName: string; email: string; role: Role; createdAt: string }
export interface PendingRequest extends AccessRequest { id: string }
export interface Settings { clubName: string; currency: string; email: string; phone: string; waveHolder: string; waveNumber: string; waveQr: string }

export interface UserService {
  accounts(): Promise<Account[]>;
  requests(): Promise<PendingRequest[]>;
  create(account: Pick<Account, 'firstName' | 'lastName' | 'email' | 'role'>): Promise<void>;
  changeRole(id: string, role: Role): Promise<void>;
  approve(requestId: string): Promise<void>;
  reject(requestId: string): Promise<void>;
}
export interface SettingsService { get(): Promise<Settings>; save(settings: Settings): Promise<void> }
