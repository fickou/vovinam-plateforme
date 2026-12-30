// Fonction publique : déployer avec --no-verify-jwt.
import { createClient } from 'npm:@supabase/supabase-js@2.45.4';
import { exact, parseRequest } from './rules.ts';

const site = Deno.env.get('SITE_URL') ?? '';
const headers = {
  'Access-Control-Allow-Origin': site,
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Content-Type': 'application/json',
};
const reply = (status: number, body: Record<string, unknown>) => new Response(JSON.stringify(body), { status, headers });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers });
  if (req.method !== 'POST' || !site) return reply(405, { code: 'method', message: 'Requête refusée' });
  const input = parseRequest(await req.json().catch(() => null));
  if (!input) return reply(400, { code: 'input', message: 'Saisie incorrecte' });
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { email } = input;
  const failed = () => reply(500, { code: 'server', message: 'La demande n’a pas pu être traitée. Réessayez.' });

  // débit : 3 essais par adresse et 60 au total par heure
  const since = new Date(Date.now() - 3600_000).toISOString();
  const count = () => db.from('access_attempts').select('*', { count: 'exact', head: true }).gt('at', since);
  const [same, all] = await Promise.all([count().eq('email', email), count()]);
  if ((same.count ?? 0) >= 3 || (all.count ?? 0) >= 60) return reply(429, { code: 'limit', message: 'Trop d’essais : réessayez dans une heure.' });
  await db.from('access_attempts').insert({ email });

  const redirectTo = `${site}/definir-mot-de-passe`;
  async function activation(firstName: string, lastName: string) {
    const invited = await db.auth.admin.inviteUserByEmail(email, { data: { first_name: firstName, last_name: lastName }, redirectTo });
    if (!invited.error) return invited.data.user?.id ?? null;
    // compte déjà créé : le lien de nouveau mot de passe l'active aussi
    const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo });
    if (error) throw error;
    return null;
  }

  try {
    const profile = await db.from('profiles').select('first_name,last_name,activated_at').ilike('email', exact(email)).limit(1).maybeSingle();
    if (profile.data) {
      if (profile.data.activated_at) return reply(200, { status: 'exists' });
      await activation(profile.data.first_name, profile.data.last_name);
      return reply(200, { status: 'invited' });
    }
    const members = await db.from('members').select('id,first_name,last_name,user_id').ilike('email', exact(email)).neq('status', 'former').limit(2);
    if (members.data?.length) {
      const [member] = members.data;
      const userId = await activation(member.first_name, member.last_name);
      if (userId && members.data.length === 1 && !member.user_id) await db.from('members').update({ user_id: userId }).eq('id', member.id);
      return reply(200, { status: 'invited' });
    }
    // nouvelle personne : une seule ligne par adresse
    const row = { first_name: input.firstName, last_name: input.lastName, email, phone: input.phone };
    const known = await db.from('access_requests').select('id,status').eq('email', email).maybeSingle();
    const saved = !known.data ? await db.from('access_requests').insert(row)
      : known.data.status === 'pending' ? { error: null }
      : await db.from('access_requests').update({ ...row, status: 'pending', handled_by: null, handled_at: null }).eq('id', known.data.id);
    return saved.error ? failed() : reply(200, { status: 'received' });
  } catch {
    return failed();
  }
});
