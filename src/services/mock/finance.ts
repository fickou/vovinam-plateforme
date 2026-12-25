import type { CotisationList, CotisationService, Entry, ListExpense, Operation, OperationService, Payment, PaymentService, Reminder, ReminderService } from '../finance.types';
import type { Scenario } from '.';

export function createMockFinance(scenario: () => Scenario, delay: number) {
  let next = 100;
  const id = () => `f${next++}`;
  const base = { seasonId: 's2', method: 'cash' as const, proof: '', notes: '' };
  let payments: Payment[] = [
    { ...base, id: 'p1', memberId: '5', type: 'registration', amount: 2000, date: '2026-12-05', status: 'validated' },
    { ...base, id: 'p2', memberId: '5', type: 'monthly', month: 12, amount: 1000, date: '2026-12-05', status: 'validated' },
    { ...base, id: 'p3', memberId: '1', type: 'registration', amount: 2000, method: 'wave', date: '2026-12-12', status: 'pending' },
  ];
  let operations: Operation[] = [{ id: 'o1', seasonId: 's2', kind: 'expense', label: 'Achat de ballons de frappe', category: '604', amount: 1500, date: '2026-12-10' }];
  let lists: CotisationList[] = [{ id: 'l1', title: 'Sortie de fin d’année' }];
  let entries: Entry[] = [{ id: 'n1', listId: 'l1', firstName: 'Awa', lastName: 'Diop', club: 'UGB', memberId: '1', amount: 5000 }];
  let expenses: ListExpense[] = [];
  let reminders: Reminder[] = [];

  async function read<T>(data: T, empty: T): Promise<T> {
    const s = scenario();
    if (s === 'loading') return new Promise<T>(() => {});
    await new Promise<void>((r) => setTimeout(r, delay));
    if (s === 'error') throw { code: 'mock_error', message: 'Erreur simulée' };
    return structuredClone(s === 'empty' ? empty : data);
  }
  const clash = (a: Omit<Payment, 'id'>, b: Omit<Payment, 'id'>) =>
    a.memberId === b.memberId && a.seasonId === b.seasonId && a.type === b.type && a.month === b.month;

  const paymentService: PaymentService = {
    list: () => read(payments, []),
    add: async (incoming) => {
      // tout ou rien : un seul doublon refuse l'ensemble
      if (incoming.some((p, i) => [...payments, ...incoming.slice(0, i)].some((x) => clash(p, x)))) {
        throw { code: 'duplicate', message: 'Ce paiement existe déjà pour ce membre sur cette saison.' };
      }
      payments = [...incoming.map((p) => ({ ...p, id: id() })), ...payments];
    },
    setStatus: async (pid, status) => { payments = payments.map((p) => (p.id === pid ? { ...p, status } : p)); },
    update: async (pid, patch) => { payments = payments.map((p) => (p.id === pid ? { ...p, ...patch } : p)); },
    remove: async (pid) => { payments = payments.filter((p) => p.id !== pid); },
  };
  const operationService: OperationService = {
    list: () => read(operations, []),
    add: async (op) => { operations = [{ ...op, id: id() }, ...operations]; },
    remove: async (oid) => { operations = operations.filter((o) => o.id !== oid); },
  };
  const cotisationService: CotisationService = {
    all: () => read({ lists, entries, expenses }, { lists: [], entries: [], expenses: [] }),
    addList: async (title) => { lists = [...lists, { id: id(), title }]; },
    renameList: async (lid, title) => { lists = lists.map((l) => (l.id === lid ? { ...l, title } : l)); },
    addEntry: async (e) => { entries = [...entries, { ...e, id: id() }]; },
    addExpense: async (e) => { expenses = [...expenses, { ...e, id: id() }]; },
    removeList: async (lid) => {
      lists = lists.filter((l) => l.id !== lid);
      entries = entries.filter((e) => e.listId !== lid);
      expenses = expenses.filter((e) => e.listId !== lid);
    },
    removeLine: async (lineId) => {
      entries = entries.filter((e) => e.id !== lineId);
      expenses = expenses.filter((e) => e.id !== lineId);
    },
  };
  const reminderService: ReminderService = {
    list: () => read(reminders, []),
    record: async (r) => { reminders = [{ ...r, id: id() }, ...reminders]; },
    clear: async () => { reminders = []; },
  };
  return {
    payments: paymentService, operations: operationService, cotisations: cotisationService, reminders: reminderService,
    hasMember: (memberId: string) => payments.some((p) => p.memberId === memberId),
    hasSeason: (seasonId: string) => payments.some((p) => p.seasonId === seasonId) || operations.some((o) => o.seasonId === seasonId),
    paymentsFor: (memberId: string, seasonId: string) => structuredClone(payments.filter((p) => p.memberId === memberId && p.seasonId === seasonId)),
  };
}
