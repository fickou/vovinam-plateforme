import type { SupabaseClient } from '@supabase/supabase-js';
import { notify } from '../live';

/** Chacun ne reçoit que les changements des lignes qu'il a le droit de lire (RLS). */
export function listenToChanges(db: SupabaseClient) {
  db.channel('changes').on('postgres_changes', { event: '*', schema: 'public' }, notify).subscribe();
}
