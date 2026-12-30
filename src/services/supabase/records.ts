import type { SupabaseClient } from '@supabase/supabase-js';
import type { DocumentService, RecordService } from '../records.types';
import { fail } from './client';

export function createSupabaseRecords(db: SupabaseClient): { records: RecordService; documents: DocumentService } {
  const records: RecordService = {
    grades: async (memberId) => {
      const { data, error } = await db.from('grade_history').select('*').eq('member_id', memberId)
        .order('awarded_on', { ascending: false }).order('created_at', { ascending: false });
      if (error) return fail('load', 'Chargement des grades impossible.');
      return data.map((g) => ({ id: g.id, grade: g.grade, date: g.awarded_on, note: g.note ?? '' }));
    },
    addGrade: async (memberId, grade, date, note) => {
      const { error } = await db.rpc('record_grade', { _member: memberId, _grade: grade, _date: date, _note: note });
      if (error) fail('rule', error.code === 'P0001' ? error.message : 'Enregistrement du grade impossible.');
    },
    account: async (userId) => {
      const { data, error } = await db.from('profiles').select('*').eq('id', userId).maybeSingle();
      if (error) return fail('load', 'Chargement du compte impossible.');
      return data && {
        userId, email: data.email ?? '', firstName: data.first_name, lastName: data.last_name,
        phone: data.phone ?? '', birthDate: data.birth_date ?? '', activatedAt: data.activated_at?.slice(0, 10) ?? '',
      };
    },
    saveAccount: async (p) => {
      const { data, error } = await db.from('profiles')
        .update({ first_name: p.firstName, last_name: p.lastName, phone: p.phone || null, birth_date: p.birthDate || null })
        .eq('id', p.userId).select('id');
      if (error || !data.length) fail('forbidden', 'Modification du compte non autorisée.');
    },
  };
  const documents: DocumentService = {
    load: async () => {
      const { data, error } = await db.from('documents').select('kind,content');
      if (error) return fail('load', 'Chargement des textes impossible.');
      return Object.fromEntries(data.map((d) => [d.kind, d.content]));
    },
    save: async (kind, content) => {
      const { data, error } = await db.from('documents').upsert({ kind, content, updated_at: new Date().toISOString() }).select('kind');
      if (error || !data.length) fail('forbidden', 'Enregistrement impossible.');
    },
  };
  return { records, documents };
}
