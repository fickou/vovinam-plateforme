import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export function createSupabase(): SupabaseClient {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY sont requis (voir .env.example).');
  return createClient(url, key);
}

/** Toutes les erreurs remontent sous la forme { code, message } du contrat. */
export const fail = (code: string, message: string): never => { throw { code, message }; };
