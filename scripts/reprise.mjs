/**
 * Reprise des données. Essai (n'écrit rien) :   node --env-file=.env.reprise scripts/reprise.mjs
 * Import réel :                                 node --env-file=.env.reprise scripts/reprise.mjs --ecrire
 */
import { createClient } from '@supabase/supabase-js';
import { convert, totals } from './reprise-conversion.mjs';

const write = process.argv.includes('--ecrire');
const env = (name) => process.env[name] || stop(`Variable ${name} manquante dans .env.reprise`);
function stop(message) { console.error(`ARRÊT : ${message}`); process.exit(1); }
const client = (prefix) => createClient(env(`${prefix}_URL`), env(`${prefix}_SERVICE_KEY`), { auth: { persistSession: false } });
if (env('ANCIEN_URL') === env('NOUVEAU_URL')) stop('les deux adresses sont identiques');
const source = client('ANCIEN');
const target = client('NOUVEAU');

async function readAll(db, table) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from(table).select('*').range(from, from + 999);
    if (error) stop(`lecture de ${table} : ${error.message}`);
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}

/** Lit un ancien fichier : image intégrée, stockage Supabase ou adresse web. */
async function readFile(reference, defaultBucket) {
  if (reference.startsWith('data:')) return await (await fetch(reference)).blob();
  const stored = reference.match(/\/storage\/v1\/object\/(?:public|sign)\/([^/]+)\/([^?]+)/);
  if (stored || !reference.startsWith('http')) {
    const [bucket, path] = stored ? [stored[1], decodeURIComponent(stored[2])] : [defaultBucket, reference];
    const { data, error } = await source.storage.from(bucket).download(path);
    if (error) throw new Error(error.message);
    return data;
  }
  const response = await fetch(reference);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return await response.blob();
}

const failures = [];
async function copyFile(reference, from, bucket, name) {
  if (!reference) return null;
  try {
    const blob = await readFile(reference, from);
    const extension = { 'image/png': 'png', 'image/webp': 'webp' }[blob.type] ?? 'jpg';
    const type = { png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg' }[extension];
    const path = `reprise/${name}.${extension}`;
    const { error } = await target.storage.from(bucket).upload(path, blob, { contentType: type, upsert: true });
    if (error) throw new Error(error.message);
    return path;
  } catch (err) {
    failures.push(`fichier ${bucket}/${name} : ${err.message}`);
    return null;
  }
}

async function put(table, rows, key = 'id') {
  for (let i = 0; i < rows.length; i += 200) {
    const { error } = await target.from(table).upsert(rows.slice(i, i + 200), { onConflict: key });
    if (error) stop(`écriture de ${table} : ${error.message}`);
  }
  console.log(`  ${table} : ${rows.length}`);
}

const tables = ['seasons', 'members', 'profiles', 'payments', 'expenses', 'board_members', 'cotisation_lists', 'cotisation_entries',
  'cotisation_expenses', 'reminders', 'order_campaigns', 'orders', 'public_gallery'];
const old = Object.fromEntries(await Promise.all(tables.map(async (t) => [t, await readAll(source, t)])));
const data = convert(old);

console.log('\nLignes à importer :');
for (const [name, rows] of Object.entries(data)) if (name !== 'problems') console.log(`  ${name} : ${rows.length}`);
console.log(`\nPoints à vérifier (${data.problems.length}) :`);
data.problems.forEach((p) => console.log(`  - ${p}`));
console.log('\nTotaux par saison :');
const before = totals(data.payments, data.operations);
console.table(Object.fromEntries(data.seasons.map((s) => [s.name, before[s.id] ?? {}])));
if (!write) { console.log('Essai terminé : rien n’a été écrit. Ajoute --ecrire pour importer.'); process.exit(0); }

// la cible doit être vide, ou ne contenir que des lignes d'un import précédent
for (const [table, rows] of [['seasons', data.seasons], ['members', data.members], ['payments', data.payments]]) {
  const known = new Set(rows.map((r) => r.id));
  if ((await readAll(target, table)).some((r) => !known.has(r.id))) stop(`la nouvelle table ${table} contient des données d'essai`);
}

console.log('\nImport :');
await put('seasons', data.seasons);
await put('members', data.members);
for (const p of data.payments) p.proof_path = await copyFile(p.proof_source, 'proofs', 'proofs', `paiement-${p.id}`);
await put('payments', data.payments.map(({ proof_source, ...p }) => p));
await put('operations', data.operations);
await put('board_members', data.board);
await put('cotisation_lists', data.lists);
await put('cotisation_entries', data.entries);
await put('cotisation_expenses', data.listExpenses);
await put('reminders', data.reminders);
const campaigns = [];
for (const { image_source, ...c } of data.campaigns) campaigns.push({ ...c, image_path: await copyFile(image_source, 'campaigns', 'media', `campagne-${c.id}`) });
await put('order_campaigns', campaigns);
await put('campaign_costs', data.costs, 'campaign_id');
await put('orders', data.orders);
const photos = [];
for (const { image_source, ...p } of data.photos) {
  const image_path = await copyFile(image_source, 'gallery', 'media', `galerie-${p.id}`);
  if (image_path) photos.push({ ...p, image_path });
}
await put('gallery_photos', photos);

const after = totals(await readAll(target, 'payments'), await readAll(target, 'operations'));
const same = data.seasons.every((s) => JSON.stringify(before[s.id] ?? null) === JSON.stringify(after[s.id] ?? null));
console.log(same ? '\nTotaux identiques.' : '\nATTENTION : les totaux diffèrent.');
if (failures.length) { console.log(`\nFichiers non copiés (${failures.length}) :`); failures.forEach((f) => console.log(`  - ${f}`)); }
