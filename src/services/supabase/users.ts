import type { SupabaseClient } from '@supabase/supabase-js';
import type { UserService } from '../admin.types';
import { toAccounts, type ProfileRow, type RoleRow } from './accounts';
import { fail } from './client';

export function createSupabaseUsers(db: SupabaseClient): UserService {
  /** Appelle la fonction serveur et reprend son message d'erreur. */
  async function manage(body: Record<string, unknown>) {
    const { data, error } = await db.functions.invoke('manage-users', { body });
    if (!error) return data as { notice?: string } | null;
    const detail = await (error as { context?: Response }).context?.json?.().catch(() => null);
    fail(detail?.code ?? 'function', detail?.message ?? 'La fonction serveur ne répond pas.');
  }
  const forbidden = () => fail('forbidden', 'Action non autorisée.');

  return {
    accounts: async () => {
      const [profiles, roles] = await Promise.all([
        db.from('profiles').select('id,first_name,last_name,email,created_at,activated_at').order('created_at'),
        db.from('user_roles').select('user_id,role'),
      ]);
      if (profiles.error || roles.error) return fail('load', 'Chargement des comptes impossible.');
      return toAccounts(profiles.data as ProfileRow[], roles.data as RoleRow[]);
    },
    requests: async () => {
      const { data, error } = await db.from('access_requests').select('id,first_name,last_name,email,phone').eq('status', 'pending').order('created_at');
      if (error) return fail('load', 'Chargement des demandes impossible.');
      return data.map((r) => ({ id: r.id, firstName: r.first_name, lastName: r.last_name, email: r.email, phone: r.phone ?? '' }));
    },
    create: async (account) => { await manage({ action: 'invite', ...account }); },
    resendInvite: async (userId) => { await manage({ action: 'resend', userId }); },
    approve: async (requestId) => (await manage({ action: 'approve', requestId }))?.notice,
    changeRole: async (id, role) => {
      const { data, error } = await db.from('user_roles').update({ role }).eq('user_id', id).select('user_id');
      if (error || data.length === 0) forbidden();
    },
    reject: async (requestId) => {
      const { data: auth } = await db.auth.getSession();
      const { data, error } = await db.from('access_requests')
        .update({ status: 'rejected', handled_by: auth.session?.user.id, handled_at: new Date().toISOString() })
        .eq('id', requestId).eq('status', 'pending').select('id');
      if (error || data.length === 0) forbidden();
    },
  };
}
