/** Conversion ancienne base → nouvelle. Fonctions pures : rien n'est lu ni écrit ici. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const INCOME = ['110', '701', '706', '758'];
const EXPENSE = ['604', '613', '624', '628'];
export const CATEGORIES = ['Entraînements', 'Compétitions', 'Événements'];
// catégories de l'ancienne application → comptes du bilan
const OLD = { transport: '624', 'matériel': '604', communication: '628', 'événement': '628', divers: '628', 'recette bureau sortant': '110', 'autre recette': '758' };

export function convert(old) {
  const problems = [];
  const note = (table, id, message) => problems.push(`${table} ${id} : ${message}`);
  const valid = (table, rows) => rows.filter((r) => UUID.test(r.id) || (note(table, r.id, 'identifiant non conforme, ignoré'), false));
  const day = (value) => (value ? String(value).slice(0, 10) : null);

  let activeSeen = false;
  const seasons = valid('seasons', old.seasons).sort((a, b) => String(b.start_date).localeCompare(String(a.start_date))).map((s) => {
    const is_active = Boolean(s.is_active) && !activeSeen;
    if (s.is_active && activeSeen) note('seasons', s.name, 'plusieurs saisons actives : seule la plus récente le reste');
    activeSeen ||= is_active;
    return { id: s.id, name: s.name, start_date: s.start_date, end_date: s.end_date, registration_fee: s.registration_fee,
      monthly_fee: s.monthly_fee, annual_total: s.annual_total, is_active };
  });

  const members = valid('members', old.members).map((m) => {
    const profile = old.profiles.find((p) => m.user_id && p.user_id === m.user_id);
    return { id: m.id, member_number: m.member_number || null, first_name: m.first_name, last_name: m.last_name, phone: m.phone || null,
      email: m.email?.trim().toLowerCase() || null, guardian_name: m.guardian_name || null, guardian_phone: m.guardian_phone || null,
      birth_date: profile?.date_of_birth ?? null, status: m.status };
  });

  const payments = valid('payments', old.payments).flatMap((p) => {
    const type = String(p.payment_type).toLowerCase();
    if (type === 'monthly' && !p.month_number) { note('payments', p.id, 'mensualité sans mois, ignorée'); return []; }
    if (type === 'annual' || type === 'other') note('payments', p.id, `type « ${type} » : affiché « Autre »`);
    return [{ id: p.id, member_id: p.member_id, season_id: p.season_id, type, month: type === 'monthly' ? p.month_number : null,
      amount: p.amount, method: String(p.payment_method).toLowerCase(), status: String(p.status ?? 'VALIDATED').toLowerCase(),
      paid_on: p.payment_date, notes: p.notes || null, created_at: p.created_at, proof_source: p.proof_url || null }];
  });

  // dans l'ancienne base, une recette est un montant négatif
  const operations = valid('expenses', old.expenses).flatMap((e) => {
    if (!e.amount) { note('expenses', e.id, 'montant nul, ignorée'); return []; }
    const kind = e.amount < 0 ? 'income' : 'expense';
    const allowed = kind === 'income' ? INCOME : EXPENSE;
    const text = String(e.category ?? '').trim();
    const mapped = OLD[text.toLowerCase()];
    let category = allowed.find((code) => text.startsWith(code)) ?? (allowed.includes(mapped) ? mapped : null);
    if (!category) {
      category = kind === 'income' ? '758' : '628';
      note('expenses', e.id, `catégorie « ${text} » classée en ${category}`);
    }
    // le libellé garde la catégorie d'origine quand le compte ne la dit pas
    const label = ['communication', 'événement'].includes(text.toLowerCase()) ? `${e.description} (${text})` : e.description;
    return [{ id: e.id, season_id: e.season_id, kind, label, category, amount: Math.abs(e.amount), happened_on: e.expense_date }];
  });

  const board = valid('board_members', old.board_members).map((b) => ({ id: b.id, season_id: b.season_id, member_id: b.member_id, position: b.position }));

  const amount = (table, row) => {
    const value = Number(row.amount ?? 0);
    if (!Number.isInteger(value)) note(table, row.id, `montant ${value} arrondi`);
    return Math.round(value);
  };
  const lists = old.cotisation_lists.map((l) => ({ id: l.id, title: l.title, created_at: l.created_at }));
  const entries = old.cotisation_entries.map((e) => ({ id: e.id, list_id: e.list_id, member_id: members.some((m) => m.id === e.member_id) ? e.member_id : null,
    first_name: e.first_name, last_name: e.last_name, club: e.club ?? '', amount: amount('cotisation_entries', e), created_at: e.created_at }));
  const listExpenses = old.cotisation_expenses.map((e) => ({ id: e.id, list_id: e.list_id, description: e.description,
    amount: amount('cotisation_expenses', e), spent_on: e.date ?? day(e.created_at) }));

  const reminders = old.reminders.filter((r) => r.status === 'sent').map((r) => ({
    id: r.id, member_id: r.member_id, season_id: r.season_id, sent_at: r.sent_at ?? r.created_at }));

  const campaigns = old.order_campaigns.map((c) => {
    if (!c.deadline) note('order_campaigns', c.name, 'sans date limite : 31/12/2027 appliqué');
    return { id: c.id, title: c.name, description: c.description || null, price: Math.round(Number(c.price)), sizes: c.available_sizes ?? [],
      deadline: c.deadline ?? '2027-12-31', is_active: c.is_active, image_source: c.image_url || null };
  });
  const costs = old.order_campaigns.map((c) => ({ campaign_id: c.id, unit_cost: Math.max(0, Math.round(Number(c.price) - Number(c.margin ?? 0))) }));
  const orders = old.orders.map((o) => {
    const campaign = campaigns.find((c) => c.id === o.campaign_id);
    if (o.quantity > 10) note('orders', o.id, 'quantité supérieure à 10 : refusée par la nouvelle base');
    return { id: o.id, campaign_id: o.campaign_id, first_name: o.first_name, last_name: o.last_name, phone: o.phone, size: o.size,
      quantity: o.quantity, notes: o.notes || null, unit_price: campaign?.price ?? 0,
      unit_cost: costs.find((c) => c.campaign_id === o.campaign_id)?.unit_cost ?? 0, status: o.is_paid ? 'paid' : 'pending', created_at: o.created_at };
  });

  const photos = old.public_gallery.map((p) => {
    const text = String(p.category ?? '').trim();
    // « Événement » au singulier ou avec des espaces reste la même catégorie
    const known = CATEGORIES.find((c) => c.toLowerCase().replace(/s$/, '') === text.toLowerCase().replace(/s$/, ''));
    if (!known) note('public_gallery', p.label, `catégorie « ${text} » remplacée par « Événements »`);
    return { id: p.id, title: p.label, category: known ?? 'Événements', position: p.order_index ?? 0, image_source: p.image_url };
  });

  return { seasons, members, payments, operations, board, lists, entries, listExpenses, reminders, campaigns, costs, orders, photos, problems };
}

/** Totaux par saison, pour comparer avant et après. */
export function totals(payments, operations) {
  const result = {};
  const add = (season, key, value) => { result[season] ??= { paiements: 0, depenses: 0, recettes: 0 }; result[season][key] += value; };
  for (const p of payments) if (p.status === 'validated') add(p.season_id, 'paiements', p.amount);
  for (const o of operations) add(o.season_id, o.kind === 'income' ? 'recettes' : 'depenses', o.amount);
  return result;
}
