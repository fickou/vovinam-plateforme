import type { SupabaseClient } from '@supabase/supabase-js';
import type { CotisationService, OperationService, Payment, PaymentService, ReminderService } from '../finance.types';
import { fetchAll } from './fetchAll';
import { fail } from './client';
import { signedUrls, upload, userId } from './files';
import { toPayment, type PaymentRow } from './mappers';

type Result = { data: unknown[] | null; error: { code?: string } | null };
function check(result: Result, messages: Record<string, string> = {}) {
  if (result.error) fail('rule', messages[result.error.code ?? ''] ?? 'Enregistrement impossible.');
  if (!result.data?.length) fail('forbidden', 'Action non autorisée.');
}
const loadFailed = () => fail('load', 'Chargement impossible.');

export function createSupabaseFinance(db: SupabaseClient): {
  payments: PaymentService; operations: OperationService; cotisations: CotisationService; reminders: ReminderService;
} {
  const validation = async (status: Payment['status']) => status === 'validated'
    ? { validated_by: await userId(db), validated_at: new Date().toISOString() }
    : { validated_by: null, validated_at: null };

  const payments: PaymentService = {
    list: async () => {
      const { data, error } = await fetchAll((from, to) => db.from('payments').select('*').neq('status', 'rejected').order('paid_on', { ascending: false }).order('id').range(from, to));
      if (error) return loadFailed();
      const rows = data as PaymentRow[];
      const urls = await signedUrls(db, 'proofs', rows.flatMap((r) => (r.proof_path ? [r.proof_path] : [])));
      return rows.map((r) => toPayment(r, r.proof_path ? urls.get(r.proof_path) ?? '' : ''));
    },
    add: async (incoming) => {
      const author = await userId(db);
      const proof = incoming[0]?.proof ? await upload(db, 'proofs', incoming[0].proof) : null;
      // une seule insertion : tous les mois sont enregistrés, ou aucun
      const rows = await Promise.all(incoming.map(async (p) => ({
        member_id: p.memberId, season_id: p.seasonId, type: p.type, month: p.month ?? null, amount: p.amount, method: p.method,
        status: p.status, paid_on: p.date, proof_path: proof, notes: p.notes || null, recorded_by: author, ...(await validation(p.status)),
      })));
      const result = await db.from('payments').insert(rows).select('id');
      if (result.error && proof) await db.storage.from('proofs').remove([proof]);
      check(result, { '23505': 'Ce paiement existe déjà pour ce membre sur cette saison.' });
    },
    setStatus: async (id, status) => check(await db.from('payments').update({ status, ...(await validation(status)) }).eq('id', id).select('id')),
    update: async (id, p) => check(await db.from('payments').update({ amount: p.amount, method: p.method, paid_on: p.date, notes: p.notes || null }).eq('id', id).select('id')),
    remove: async (id) => {
      const result = await db.from('payments').delete().eq('id', id).select('proof_path');
      check(result);
      const path = (result.data?.[0] as { proof_path: string | null }).proof_path;
      if (!path) return;
      const { count } = await db.from('payments').select('id', { count: 'exact', head: true }).eq('proof_path', path);
      if (count === 0) await db.storage.from('proofs').remove([path]);
    },
  };

  const operations: OperationService = {
    list: async () => {
      const { data, error } = await fetchAll((from, to) => db.from('operations').select('*').order('happened_on', { ascending: false }).order('id').range(from, to));
      if (error) return loadFailed();
      return data.map((o) => ({ id: o.id, seasonId: o.season_id, kind: o.kind, label: o.label, category: o.category, amount: o.amount, date: o.happened_on }));
    },
    add: async (o) => check(await db.from('operations').insert({
      season_id: o.seasonId, kind: o.kind, label: o.label, category: o.category, amount: o.amount, happened_on: o.date, recorded_by: await userId(db),
    }).select('id')),
    remove: async (id) => check(await db.from('operations').delete().eq('id', id).select('id')),
  };

  const cotisations: CotisationService = {
    all: async () => {
      const [lists, entries, expenses] = await Promise.all([
        db.from('cotisation_lists').select('*').order('created_at'),
        fetchAll((from, to) => db.from('cotisation_entries').select('*').order('created_at').order('id').range(from, to)),
        db.from('cotisation_expenses').select('*').order('spent_on'),
      ]);
      if (lists.error || entries.error || expenses.error) return loadFailed();
      return {
        lists: lists.data.map((l) => ({ id: l.id, title: l.title })),
        entries: entries.data.map((e) => ({ id: e.id, listId: e.list_id, firstName: e.first_name, lastName: e.last_name, club: e.club, memberId: e.member_id ?? '', amount: e.amount })),
        expenses: expenses.data.map((e) => ({ id: e.id, listId: e.list_id, description: e.description, amount: e.amount, date: e.spent_on })),
      };
    },
    addList: async (title) => check(await db.from('cotisation_lists').insert({ title }).select('id')),
    renameList: async (id, title) => check(await db.from('cotisation_lists').update({ title }).eq('id', id).select('id')),
    addEntry: async (e) => check(await db.from('cotisation_entries').insert({
      list_id: e.listId, member_id: e.memberId || null, first_name: e.firstName, last_name: e.lastName, club: e.club, amount: e.amount,
    }).select('id')),
    addExpense: async (e) => check(await db.from('cotisation_expenses').insert({ list_id: e.listId, description: e.description, amount: e.amount, spent_on: e.date }).select('id')),
    removeList: async (id) => check(await db.from('cotisation_lists').delete().eq('id', id).select('id')),
    // l'écran ne précise pas la table : on essaie les entrées, puis les dépenses
    removeLine: async (id) => {
      const entry = await db.from('cotisation_entries').delete().eq('id', id).select('id');
      if (!entry.error && entry.data.length) return;
      check(await db.from('cotisation_expenses').delete().eq('id', id).select('id'));
    },
  };

  const reminders: ReminderService = {
    list: async () => {
      const { data, error } = await fetchAll((from, to) => db.from('reminders').select('*').order('sent_at', { ascending: false }).order('id').range(from, to));
      if (error) return loadFailed();
      return data.map((r) => ({ id: r.id, memberId: r.member_id, seasonId: r.season_id, amount: r.amount_due ?? 0, date: String(r.sent_at).slice(0, 10) }));
    },
    record: async (r) => check(await db.from('reminders').insert({ member_id: r.memberId, season_id: r.seasonId, amount_due: r.amount }).select('id')),
    clear: async () => check(await db.from('reminders').delete().not('id', 'is', null).select('id')),
  };

  return { payments, operations, cotisations, reminders };
}
