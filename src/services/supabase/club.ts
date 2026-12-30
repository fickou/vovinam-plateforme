import type { SupabaseClient } from '@supabase/supabase-js';
import type { BoardService, MemberService, SeasonService } from '../club.types';
import { fetchAll } from './fetchAll';
import { fail } from './client';
import { fromMember, toMember, toPost, toSeason, type BoardRow, type MemberRow, type SeasonRow } from './mappers';

/** Une écriture refusée par les droits ne renvoie aucune ligne : on le signale. */
function check(result: { data: unknown[] | null; error: { code?: string; message: string } | null }, messages: Record<string, string> = {}, none = 'Action non autorisée.') {
  if (result.error) fail('rule', messages[result.error.code ?? ''] ?? 'Enregistrement impossible.');
  if (!result.data?.length) fail('forbidden', none);
}

export function createSupabaseClub(db: SupabaseClient): { members: MemberService; seasons: SeasonService; board: BoardService } {
  const members: MemberService = {
    list: async () => {
      const { data, error } = await fetchAll((from, to) => db.from('members').select('*').order('last_name').order('first_name').order('id').range(from, to));
      if (error) return fail('load', 'Chargement des membres impossible.');
      // visible des seuls administrateurs (les droits masquent les profils aux autres)
      const profiles = await db.from('profiles').select('id,activated_at').not('activated_at', 'is', null);
      const active = new Set((profiles.data ?? []).map((p) => p.id));
      return (data as MemberRow[]).map((r) => ({ ...toMember(r), activated: Boolean(r.user_id && active.has(r.user_id)) }));
    },
    save: async (member, id) => {
      const row = fromMember(member);
      check(await (id ? db.from('members').update(row).eq('id', id) : db.from('members').insert(row)).select('id'));
    },
    remove: async (id) => check(await db.from('members').delete().eq('id', id).select('id'),
      { '23503': 'Ce membre a des écritures, des grades ou siège au bureau : passez-le au statut « Ancien ».' }),
  };

  async function activate(id: string) {
    const { error } = await db.rpc('activate_season', { _season: id });
    if (error) fail('rule', 'Activation impossible.');
  }
  const seasons: SeasonService = {
    list: async () => {
      const { data, error } = await db.from('seasons').select('*').order('start_date', { ascending: false });
      if (error) return fail('load', 'Chargement des saisons impossible.');
      return (data as SeasonRow[]).map(toSeason);
    },
    create: async (s) => {
      const result = await db.from('seasons').insert({
        name: s.name, start_date: s.start, end_date: s.end, registration_fee: s.registrationFee,
        monthly_fee: s.monthlyFee, annual_total: s.annualTotal,
      }).select('id');
      check(result, { '23505': 'Cette saison existe déjà.', '23514': 'Vérifiez les dates et les montants.' });
      if (s.active) await activate(result.data![0].id);
    },
    activate,
    remove: async (id) => check(await db.from('seasons').delete().eq('id', id).eq('is_active', false).select('id'),
      { '23503': 'Cette saison a des écritures ou un bureau enregistré.' }, 'La saison active ne peut pas être supprimée.'),
  };

  const board: BoardService = {
    list: async () => {
      const { data, error } = await db.from('board_members').select('*');
      if (error) return fail('load', 'Chargement du bureau impossible.');
      return (data as BoardRow[]).map(toPost);
    },
    nominate: async (p) => check(await db.from('board_members').insert({ season_id: p.seasonId, member_id: p.memberId, position: p.position }).select('id'),
      { '23505': 'Ce membre occupe déjà ce poste.' }),
    remove: async (id) => check(await db.from('board_members').delete().eq('id', id).select('id')),
  };

  return { members, seasons, board };
}
