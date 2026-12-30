export interface Grade { id: string; grade: string; date: string; note: string }
export interface AccountProfile { userId: string; email: string; firstName: string; lastName: string; phone: string; birthDate: string; activatedAt: string }

export interface RecordService {
  /** Du plus récent au plus ancien. Rien ne se modifie ni ne se supprime. */
  grades(memberId: string): Promise<Grade[]>;
  addGrade(memberId: string, grade: string, date: string, note: string): Promise<void>;
  account(userId: string): Promise<AccountProfile | null>;
  saveAccount(profile: AccountProfile): Promise<void>;
}
export interface DocumentService {
  load(): Promise<Record<string, Record<string, string>>>;
  save(kind: string, values: Record<string, string>): Promise<void>;
}
