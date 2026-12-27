import type { SupabaseClient, User as AuthUser } from '@supabase/supabase-js';
import type { Role, User } from '../../types';
import type { AuthService } from '../contracts';
import { fail } from './client';

export function createSupabaseAuth(db: SupabaseClient, onUser: (user: User | null) => Promise<void>): AuthService {
  async function load(account: AuthUser): Promise<User> {
    const [profile, role] = await Promise.all([
      db.from('profiles').select('first_name,last_name').eq('id', account.id).single(),
      db.from('user_roles').select('role').eq('user_id', account.id).single(),
    ]);
    if (profile.error || role.error) return fail('profile', 'Compte incomplet : contactez un administrateur.');
    const user: User = {
      id: account.id, role: role.data.role as Role,
      firstName: profile.data.first_name || (account.email ?? '').split('@')[0],
      lastName: profile.data.last_name,
    };
    await onUser(user);
    return user;
  }

  return {
    currentUser: async () => {
      const { data } = await db.auth.getSession();
      return data.session ? load(data.session.user).catch(() => null) : null;
    },
    signIn: async (email, password) => {
      const { data, error } = await db.auth.signInWithPassword({ email: email.trim(), password });
      if (error) return fail('invalid_credentials', 'Identifiants invalides. Vérifiez votre email et votre mot de passe.');
      return load(data.user);
    },
    signOut: async () => {
      await db.auth.signOut();
      await onUser(null);
    },
    requestAccess: async (r) => {
      // pas de .select() : le visiteur peut déposer une demande, pas la relire
      const { error } = await db.from('access_requests')
        .insert({ first_name: r.firstName, last_name: r.lastName, email: r.email, phone: r.phone || null });
      if (error) fail('request', 'La demande n’a pas pu être envoyée. Réessayez.');
    },
    setPassword: async (password) => {
      const { data } = await db.auth.getSession();
      if (!data.session) fail('link', 'Lien expiré ou déjà utilisé : demandez une nouvelle invitation.');
      const { error } = await db.auth.updateUser({ password });
      if (error) fail('password', 'Mot de passe refusé. Choisissez-en un plus long et moins courant.');
    },
    resetPassword: async (email) => {
      // Supabase ne dit pas si l'adresse a un compte ; seules les vraies pannes remontent
      const { error } = await db.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/definir-mot-de-passe` });
      if (error) fail('reset', error.status === 429 ? 'Trop de demandes : réessayez dans quelques minutes.' : 'L’envoi a échoué. Réessayez.');
    },
    switchRole: async () => fail('demo', 'Le changement de rôle n’existe qu’en démonstration.'),
  };
}
