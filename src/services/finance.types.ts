export const methods = { cash: 'Espèces', wave: 'Wave', transfer: 'Virement', other: 'Autre' } as const;
export type Method = keyof typeof methods;
export const paymentTypes = { registration: 'Inscription', monthly: 'Mensuelle', other: 'Autre' } as const;
export interface Payment {
  id: string; memberId: string; seasonId: string; type: 'registration' | 'monthly' | 'other'; month?: number;
  amount: number; method: Method; date: string; status: 'validated' | 'pending'; proof: string; notes: string;
}
export const expenseCategories = { '604': 'Achats', '613': 'Locations', '624': 'Transports', '628': 'Frais divers' } as const;
export const incomeCategories = { '110': 'Report', '701': 'Ventes', '706': 'Cotisations et inscriptions', '758': 'Produits divers' } as const;
export interface Operation { id: string; seasonId: string; kind: 'expense' | 'income'; label: string; category: string; amount: number; date: string }
export interface CotisationList { id: string; title: string }
export interface Entry { id: string; listId: string; firstName: string; lastName: string; club: string; memberId: string; amount: number }
export interface ListExpense { id: string; listId: string; description: string; amount: number; date: string }
export interface Reminder { id: string; memberId: string; seasonId: string; amount: number; date: string }

type New<T> = Omit<T, 'id'>;
export interface PaymentService {
  list(): Promise<Payment[]>;
  add(payments: New<Payment>[]): Promise<void>;
  setStatus(id: string, status: Payment['status']): Promise<void>;
  update(id: string, patch: Pick<Payment, 'amount' | 'method' | 'date' | 'notes'>): Promise<void>;
  remove(id: string): Promise<void>;
}
export interface OperationService { list(): Promise<Operation[]>; add(op: New<Operation>): Promise<void>; remove(id: string): Promise<void> }
export interface CotisationService {
  all(): Promise<{ lists: CotisationList[]; entries: Entry[]; expenses: ListExpense[] }>;
  addList(title: string): Promise<void>;
  renameList(id: string, title: string): Promise<void>;
  addEntry(entry: New<Entry>): Promise<void>;
  addExpense(expense: New<ListExpense>): Promise<void>;
  removeList(id: string): Promise<void>;
  removeLine(id: string): Promise<void>;
}
export interface ReminderService { list(): Promise<Reminder[]>; record(r: New<Reminder>): Promise<void>; clear(): Promise<void> }
