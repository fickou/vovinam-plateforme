import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { initialLink } from './authLink';

export function createSupabase(): SupabaseClient {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY sont requis (voir .env.example).');
  // arrivé sur l'accueil depuis un e-mail : on conduit au bon écran, avant le routeur
  if (initialLink.needsPassword && window.location.pathname !== '/definir-mot-de-passe') {
    window.history.replaceState(null, '', `/definir-mot-de-passe${window.location.hash}`);
  }
  return createClient(url, key);
}

/** Toutes les erreurs remontent sous la forme { code, message } du contrat. */
export const fail = (code: string, message: string): never => { throw { code, message }; };
