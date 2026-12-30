import type { DocumentService, Grade, RecordService } from '../records.types';

export function createMockRecords() {
  const history = new Map<string, Grade[]>([['5', [{ id: 'g1', grade: 'Bleue', date: '2026-06-20', note: '' }]]]);
  const texts: Record<string, Record<string, string>> = {};
  let next = 1;
  const records: RecordService = {
    grades: async (id) => structuredClone(history.get(id) ?? []),
    addGrade: async (id, grade, date, note) => {
      const list = history.get(id) ?? [];
      if (list[0]?.grade === grade) throw { code: 'rule', message: 'Ce grade est déjà le grade actuel.' };
      history.set(id, [{ id: `n${next++}`, grade, date, note }, ...list]);
    },
    account: async () => null,
    saveAccount: async () => {},
  };
  const documents: DocumentService = {
    load: async () => structuredClone(texts),
    save: async (kind, values) => { texts[kind] = structuredClone(values); },
  };
  return { records, documents };
}
