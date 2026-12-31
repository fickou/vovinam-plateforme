import { createClient } from 'npm:@supabase/supabase-js@2.45.4';
import { canAssign, parseInput, type Role } from './rules.ts';

const site = Deno.env.get('SITE_URL') ?? '';
const headers = {
  'Access-Control-Allow-Origin': site,
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Content-Type': 'application/json',
};
const reply = (status: number, body: Record<string, unknown>) => new Response(JSON.stringify(body), { status, headers });
const fail = (status: number, code: string, message: string) => reply(status, { code, message });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers });
  if (req.method !== 'POST') return fail(405, 'method', 'Méthode non autorisée');
  if (!site) return fail(500, 'config', 'SITE_URL n’est pas défini');

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  // qui appelle ? on vérifie son jeton, puis son rôle en base
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer /, '');
  const { data: auth } = await db.auth.getUser(token);
  if (!auth.user) return fail(401, 'auth', 'Connexion requise');
  const { data: own } = await db.from('user_roles').select('role').eq('user_id', auth.user.id).single();
  const actor = own?.role as Role | undefined;
  if (actor !== 'admin' && actor !== 'super_admin') return fail(403, 'forbidden', 'Accès refusé');

  const input = parseInput(await req.json().catch(() => null));
  if (!input) return fail(400, 'input', 'Saisie incorrecte');

  async function invite(email: string, firstName: string, lastName: string) {
    return await db.auth.admin.inviteUserByEmail(email, {
      data: { first_name: firstName, last_name: lastName },
      redirectTo: `${site}/definir-mot-de-passe`,
    });
  }

  /** Relie la fiche membre qui porte la même adresse, seulement s'il n'y en a qu'une. */
  async function linkMember(userId: string, email: string) {
    const pattern = email.replace(/[\\%_]/g, '\\$&');
    const { data } = await db.from('members').select('id').is('user_id', null).ilike('email', pattern);
    if (data?.length === 1) await db.from('members').update({ user_id: userId }).eq('id', data[0].id);
  }

  if (input.action === 'resend') {
    const { data: profile } = await db.from('profiles').select('email,first_name,last_name,activated_at').eq('id', input.userId).maybeSingle();
    if (!profile?.email) return fail(404, 'account', 'Compte introuvable');
    if (profile.activated_at) return fail(400, 'activated', 'Ce compte est déjà activé');
    const again = await invite(profile.email, profile.first_name, profile.last_name);
    if (!again.error) return reply(200, { ok: true });
    // invitation refusée pour un compte existant : le lien de mot de passe l'active aussi
    const { error } = await db.auth.resetPasswordForEmail(profile.email, { redirectTo: `${site}/definir-mot-de-passe` });
    if (error) return fail(429, 'mail', 'Envoi refusé : réessayez dans quelques minutes');
    return reply(200, { ok: true });
  }

  if (input.action === 'invite') {
    if (!canAssign(actor, input.role)) return fail(403, 'forbidden', 'Vous ne pouvez pas attribuer ce rôle');
    const { data, error } = await invite(input.email, input.firstName, input.lastName);
    if (error || !data.user) return fail(400, 'invite', 'Invitation impossible : compte existant ou envoi refusé');
    if (input.role !== 'member') {
      const { error: roleError } = await db.from('user_roles').update({ role: input.role }).eq('user_id', data.user.id);
      if (roleError) return fail(500, 'role', 'Compte invité, mais le rôle n’a pas été attribué');
    }
    await linkMember(data.user.id, input.email);
    return reply(200, { ok: true });
  }

  // approbation : la demande est réservée d'abord, pour ne pas être traitée deux fois
  const { data: request } = await db.from('access_requests')
    .update({ status: 'approved', handled_by: auth.user.id, handled_at: new Date().toISOString() })
    .eq('id', input.requestId).eq('status', 'pending').select().maybeSingle();
  if (!request) return fail(404, 'request', 'Demande introuvable ou déjà traitée');

  const { data, error } = await invite(request.email.trim().toLowerCase(), request.first_name, request.last_name);
  if (error || !data.user) {
    await db.from('access_requests').update({ status: 'pending', handled_by: null, handled_at: null }).eq('id', request.id);
    return fail(400, 'invite', error?.message ?? 'Invitation impossible');
  }
  await linkMember(data.user.id, request.email.trim().toLowerCase());
  return reply(200, { ok: true });
});
