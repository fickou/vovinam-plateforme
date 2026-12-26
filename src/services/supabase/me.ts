import type { SupabaseClient } from '@supabase/supabase-js';
import type { SettingsService } from '../admin.types';
import type { MeService } from '../club.types';
import { fail } from './client';
import { signedUrls, upload, userId } from './files';
import { toMember, toPayment, toSeason, type MemberRow, type PaymentRow, type SeasonRow } from './mappers';

export function createSupabaseMe(db: SupabaseClient): { me: MeService; settings: SettingsService } {
  const me: MeService = {
    profile: async () => {
      const { data, error } = await db.from('profiles').select('*').eq('id', await userId(db)).single();
      if (error) return fail('load', 'Chargement du profil impossible.');
      const urls = await signedUrls(db, 'avatars', data.avatar_path ? [data.avatar_path] : []);
      return {
        firstName: data.first_name, lastName: data.last_name, email: data.email ?? '', phone: data.phone ?? '',
        birthDate: data.birth_date ?? '', photo: urls.get(data.avatar_path) ?? '',
      };
    },
    saveProfile: async (p) => {
      // la photo n'est renvoyée que si elle vient d'être choisie
      const avatar = p.photo.startsWith('data:') ? { avatar_path: await upload(db, 'avatars', p.photo) } : {};
      const { error } = await db.from('profiles')
        .update({ first_name: p.firstName, last_name: p.lastName, phone: p.phone || null, birth_date: p.birthDate || null, ...avatar })
        .eq('id', await userId(db));
      if (error) fail('rule', 'Enregistrement impossible.');
    },
    space: async () => {
      const [member, season] = await Promise.all([
        db.from('members').select('*').eq('user_id', await userId(db)).maybeSingle(),
        db.from('seasons').select('*').eq('is_active', true).maybeSingle(),
      ]);
      if (member.error || season.error) return fail('load', 'Chargement impossible.');
      let rows: PaymentRow[] = [];
      if (member.data && season.data) {
        const result = await db.from('payments').select('*').eq('member_id', member.data.id).eq('season_id', season.data.id).neq('status', 'rejected');
        if (result.error) return fail('load', 'Chargement des paiements impossible.');
        rows = result.data as PaymentRow[];
      }
      return {
        member: member.data ? toMember(member.data as MemberRow) : null,
        season: season.data ? toSeason(season.data as SeasonRow) : null,
        payments: rows.map((r) => toPayment(r)),
      };
    },
  };

  const settings: SettingsService = {
    get: async () => {
      const { data, error } = await db.from('settings').select('*').single();
      if (error) return fail('load', 'Chargement des paramètres impossible.');
      return {
        clubName: data.club_name, currency: data.currency, email: data.email ?? '', phone: data.phone ?? '',
        waveHolder: data.wave_holder ?? '', waveNumber: data.wave_number ?? '',
        waveQr: data.wave_qr_path ? db.storage.from('media').getPublicUrl(data.wave_qr_path).data.publicUrl : '',
      };
    },
    save: async (s) => {
      const qr = s.waveQr.startsWith('data:') ? { wave_qr_path: await upload(db, 'media', s.waveQr) } : {};
      const { data, error } = await db.from('settings').update({
        club_name: s.clubName, currency: s.currency, email: s.email || null, phone: s.phone || null,
        wave_holder: s.waveHolder || null, wave_number: s.waveNumber || null, ...qr,
      }).eq('id', true).select('id');
      if (error || !data.length) fail('forbidden', 'Enregistrement impossible.');
    },
  };
  return { me, settings };
}
