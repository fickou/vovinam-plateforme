/** Contrôle la plateforme en ligne comme le ferait un inconnu. Lecture seule.
 *  node --env-file=.env.local scripts/audit.mjs */
import { createClient } from '@supabase/supabase-js';

const site = process.env.AUDIT_SITE ?? 'https://www.vovinamugb.com';
const url = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_ANON_KEY;
if (!url || !key) { console.error('VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY requis'); process.exit(1); }
const options = { auth: { persistSession: false } };
let failures = 0;
const report = (ok, label, detail = '') => { if (!ok) failures++; console.log(`${ok ? 'OK   ' : 'ÉCHEC'} ${label}${detail ? ` (${detail})` : ''}`); };
const hidden = async (db, table) => { const { data, error } = await db.from(table).select('*').limit(1); return Boolean(error) || data.length === 0; };

const anon = createClient(url, key, options);
console.log('\nVisiteur');
for (const table of ['profiles', 'user_roles', 'members', 'payments', 'operations', 'cotisation_lists', 'cotisation_entries', 'cotisation_expenses',
  'reminders', 'orders', 'campaign_costs', 'access_requests', 'seasons', 'board_members', 'settings', 'grade_history', 'documents']) {
  report(await hidden(anon, table), `ne lit pas ${table}`);
}
const none = '00000000-0000-0000-0000-000000000000';
report(Boolean((await anon.from('members').delete().eq('id', none)).error), 'ne peut pas supprimer un membre');
report(Boolean((await anon.from('settings').update({ wave_number: '0' }).eq('id', true)).error), 'ne peut pas changer le numéro Wave');
report(Boolean((await anon.rpc('activate_season', { _season: none })).error), 'ne peut pas activer une saison');
for (const bucket of ['proofs', 'avatars']) {
  const { data } = await anon.storage.from(bucket).list('');
  report(!data || data.length === 0, `ne liste pas les fichiers « ${bucket} »`);
}

console.log('\nServeur');
const settings = await (await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })).json();
report(settings.disable_signup === true, 'inscription libre désactivée');
const called = await fetch(`${url}/functions/v1/manage-users`, { method: 'POST', headers: { apikey: key, Authorization: `Bearer ${key}` }, body: '{}' });
report(called.status === 401 || called.status === 403, 'fonction d’invitation fermée aux inconnus', `HTTP ${called.status}`);
const preflight = await fetch(`${url}/functions/v1/manage-users`, { method: 'OPTIONS', headers: { Origin: 'https://exemple-hostile.test', 'Access-Control-Request-Method': 'POST' } });
const allowed = preflight.headers.get('access-control-allow-origin');
report(allowed !== '*' && allowed !== 'https://exemple-hostile.test', 'CORS limité au site', allowed ?? 'aucun');

console.log('\nSite et fichiers envoyés au navigateur');
const page = await fetch(site);
for (const header of ['content-security-policy', 'x-frame-options', 'x-content-type-options', 'strict-transport-security']) report(page.headers.has(header), `en-tête ${header}`);
let code = await page.text();
for (const [, path] of code.matchAll(/src="(\/assets\/[^"]+\.js)"/g)) code += await (await fetch(new URL(path, site))).text();
const roles = [...code.matchAll(/eyJ[\w-]+\.(eyJ[\w-]+)\.[\w-]+/g)].map((m) => JSON.parse(Buffer.from(m[1], 'base64url').toString()).role);
report(!roles.includes('service_role') && !/sb_secret_[A-Za-z0-9]/.test(code), 'aucune clé secrète dans le navigateur');

if (process.env.AUDIT_EMAIL) {
  console.log('\nCompte « Pratiquant »');
  const member = createClient(url, key, options);
  const { data, error } = await member.auth.signInWithPassword({ email: process.env.AUDIT_EMAIL, password: process.env.AUDIT_PASSWORD });
  if (error) report(false, 'connexion du compte de test', error.message);
  else {
    const id = data.user.id;
    const role = (await member.from('user_roles').select('role').eq('user_id', id).single()).data?.role;
    if (role !== 'member') report(false, 'le compte de test doit être « Pratiquant »', role);
    else {
      report((await member.from('profiles').select('id')).data?.every((p) => p.id === id) ?? true, 'ne voit que son profil');
      const own = (await member.from('members').select('id,user_id')).data ?? [];
      report(own.every((m) => m.user_id === id), 'ne voit que sa fiche');
      const paid = (await member.from('payments').select('member_id')).data ?? [];
      report(paid.every((p) => own.some((m) => m.id === p.member_id)), 'ne voit que ses paiements');
      for (const table of ['operations', 'cotisation_entries', 'orders', 'reminders', 'access_requests']) report(await hidden(member, table), `ne lit pas ${table}`);
      const changed = await member.from('user_roles').update({ role: 'super_admin' }).eq('user_id', id).select();
      report(Boolean(changed.error) || changed.data.length === 0, 'ne peut pas changer son rôle');
    }
    await member.auth.signOut();
  }
} else console.log('\n(Compte « Pratiquant » non testé : AUDIT_EMAIL et AUDIT_PASSWORD absents.)');

if (process.env.ANCIEN_URL && process.env.ANCIEN_ANON_KEY) {
  console.log('\nAncienne base');
  const old = createClient(process.env.ANCIEN_URL, process.env.ANCIEN_ANON_KEY, options);
  const { count, error } = await old.from('profiles').select('*', { count: 'exact', head: true });
  report(Boolean(error) || !count, 'les profils ne sont plus lisibles sans connexion', error ? 'refusé' : `${count} lisibles`);
}
console.log(`\n${failures === 0 ? 'Aucun échec.' : `${failures} échec(s).`}`);
process.exit(failures ? 1 : 0);
