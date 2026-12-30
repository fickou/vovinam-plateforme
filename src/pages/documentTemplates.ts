/** Modèles de documents : champs du formulaire, puis mise en forme. Textes d'exemple à adapter. */
export const kinds = ['Carte d’accès', 'Rappel', 'Renouvellement', 'Règlement', 'Principes', 'Programme', 'Passage'] as const;
export type Kind = (typeof kinds)[number];
export type Values = Record<string, string>;
export interface Field { key: string; label: string; value: string; area?: boolean; hint?: string }

export type Block =
  | { type: 'text'; text: string; bold?: boolean; muted?: boolean }
  | { type: 'articles'; rows: [string, string][] }
  | { type: 'numbered'; rows: [string, string][] }
  | { type: 'table'; rows: [string, string][] }
  | { type: 'bullets'; title: string; lines: string[] };
export interface Doc { title: string; subtitle: string; blocks: Block[] }

const f = (key: string, label: string, value: string, area = false, hint?: string): Field => ({ key, label, value, area, hint });
const person = [f('firstName', 'Prénom', 'Prénom'), f('lastName', 'Nom', 'NOM')];
const season = f('season', 'Saison', '2026-2027');
const signature = f('signature', 'Signature', 'Le bureau du club');
const lines = (rows: string[]) => rows.join('\n');

export const fields: Record<Kind, Field[]> = {
  'Carte d’accès': [...person, f('grade', 'Grade', 'Bleue'), f('number', 'Matricule', '20260001'), season, f('until', 'Valide jusqu’au', '31/07/2027')],
  Rappel: [...person, season, f('month', 'Mois dû', 'Décembre'), f('amount', 'Montant', '1 000 FCFA'), f('deadline', 'Date limite', '31/12/2026'),
    f('message', 'Message', 'Sauf erreur de notre part, votre mensualité n’a pas encore été reçue par le club. Nous vous remercions de bien vouloir la régulariser avant la date limite indiquée ci-dessous.', true),
    f('closing', 'Après le paiement', 'Après paiement, merci d’envoyer la capture d’écran de votre transfert au club afin que nous puissions valider votre règlement.', true), signature],
  Renouvellement: [...person, season, f('registration', 'Inscription', '2 000 FCFA'), f('monthly', 'Mensualité', '1 000 FCFA'), f('total', 'Total de la saison', '10 000 FCFA'), f('deadline', 'Date limite', '31/12/2026'),
    f('message', 'Message', 'La nouvelle saison commence. Nous serions heureux de vous compter de nouveau parmi nous : renouvelez votre adhésion avant la date limite.', true), signature],
  Règlement: [f('title', 'Titre', 'Règlement intérieur'), season,
    f('articles', 'Articles', lines([
      'Assiduité : Les pratiquants suivent régulièrement les séances et préviennent en cas d’absence prolongée.',
      'Tenue : La tenue du club est exigée à l’entraînement. Elle doit être propre et en bon état.',
      'Respect : Respect des entraîneurs, des partenaires et du matériel. Toute violence ou moquerie est proscrite.',
      'Sécurité : Les techniques s’exécutent sous la supervision d’un entraîneur. Bijoux et objets dangereux sont retirés.',
      'Cotisations : L’inscription et les mensualités sont réglées dans les délais indiqués par le bureau.',
      'Discipline : Tout manquement peut entraîner un avertissement, puis une suspension.',
    ]), true, 'Une ligne par article, au format « Titre : texte ».'),
    f('date', 'Date d’application', '01/12/2026'), signature],
  Principes: [f('title', 'Titre', 'Les principes du club'), season,
    f('intro', 'Introduction', 'Dix principes guident chaque pratiquant, à l’entraînement comme dans la vie quotidienne.', true),
    f('principles', 'Principes', lines(['Respect : envers chacun', 'Humilité : apprendre sans cesse', 'Persévérance : ne pas abandonner', 'Solidarité : avancer ensemble', 'Discipline : la rigueur au quotidien',
      'Courage : affronter ses limites', 'Honnêteté : dans la parole et les actes', 'Maîtrise de soi : garder son calme', 'Partage : transmettre son savoir', 'Dépassement : viser le meilleur de soi']),
      true, 'Une ligne par principe, au format « Nom : explication ».')],
  Programme: [f('title', 'Titre', 'Programme de la saison'), season, f('days', 'Séances', 'Lundi, mercredi et vendredi · 18h00 – 20h00'), f('place', 'Lieu', 'Salle d’entraînement'),
    f('program', 'Calendrier', lines(['Décembre : Reprise des cours et inscriptions', 'Janvier : Stage de perfectionnement technique', 'Février : Séances de renforcement physique', 'Mars : Démonstration ouverte aux étudiants',
      'Avril : Préparation au passage de grade', 'Mai : Passage de grade', 'Juin : Rencontre amicale inter-clubs', 'Juillet : Bilan de saison et clôture']), true, 'Une ligne par date, au format « Mois : activité ».'),
    f('note', 'Note de bas de page', 'Programme indicatif, susceptible d’ajustements par le bureau.')],
  Passage: [...person, season, f('grade', 'Grade actuel', 'Bleue'), f('target', 'Grade visé', 'Jaune'), f('date', 'Date', '20/06/2027'), f('time', 'Heure', '09h00'), f('place', 'Lieu', 'Lieu de l’examen'),
    f('bring', 'À prévoir', lines(['Tenue complète et ceinture actuelle', 'Être à jour de ses cotisations', 'Arriver 30 minutes avant le début']), true, 'Une ligne par élément.'), signature],
};

export const defaults = (kind: Kind): Values => Object.fromEntries(fields[kind].map((x) => [x.key, x.value]));
/** Champs propres à une personne : jamais mémorisés dans le navigateur. */
export const personal = ['firstName', 'lastName', 'grade', 'number', 'target'];

const nonEmpty = (text: string) => text.split('\n').map((l) => l.trim()).filter(Boolean);
/** « Titre : texte » ; une ligne sans « : » reste un texte seul. */
export const pairs = (text: string): [string, string][] => nonEmpty(text).map((line) => {
  const at = line.indexOf(':');
  return at < 0 ? [line, ''] : [line.slice(0, at).trim(), line.slice(at + 1).trim()];
});

export function build(kind: Exclude<Kind, 'Carte d’accès'>, v: Values, wave = ''): Doc {
  const name = `${v.firstName} ${v.lastName}`.trim();
  const subtitle = `Saison ${v.season}`;
  const hello: Block = { type: 'text', text: `Bonjour ${v.firstName},`, bold: true };
  const sign: Block = { type: 'text', text: v.signature ?? '', bold: true };
  switch (kind) {
    case 'Rappel':
      return { title: 'Rappel de cotisation', subtitle, blocks: [hello, { type: 'text', text: v.message },
        { type: 'table', rows: [['Membre', name], ['Mois concerné', v.month], ['Montant dû', v.amount], ['Date limite', v.deadline], ...(wave ? [['Paiement Wave', wave] as [string, string]] : [])] },
        { type: 'text', text: v.closing }, sign] };
    case 'Renouvellement':
      return { title: 'Renouvellement d’adhésion', subtitle, blocks: [hello, { type: 'text', text: v.message },
        { type: 'table', rows: [['Membre', name], ['Inscription', v.registration], ['Mensualité', v.monthly], ['Total de la saison', v.total], ['Date limite', v.deadline], ...(wave ? [['Paiement Wave', wave] as [string, string]] : [])] }, sign] };
    case 'Règlement':
      return { title: v.title, subtitle, blocks: [{ type: 'articles', rows: pairs(v.articles) }, { type: 'text', text: `Fait à Saint-Louis, le ${v.date}. ${v.signature}.`, muted: true }] };
    case 'Principes':
      return { title: v.title, subtitle, blocks: [{ type: 'text', text: v.intro }, { type: 'numbered', rows: pairs(v.principles) }] };
    case 'Programme':
      return { title: v.title, subtitle, blocks: [{ type: 'table', rows: [['Séances', v.days], ['Lieu', v.place]] },
        { type: 'table', rows: pairs(v.program) }, { type: 'text', text: v.note, muted: true }] };
    case 'Passage':
      return { title: 'Convocation au passage de grade', subtitle, blocks: [{ type: 'text', text: `${name},`, bold: true },
        { type: 'text', text: 'Vous êtes convoqué(e) à l’examen de passage de grade dont les modalités figurent ci-dessous.' },
        { type: 'table', rows: [['Grade actuel', v.grade], ['Grade visé', v.target], ['Date', v.date], ['Heure', v.time], ['Lieu', v.place]] },
        { type: 'bullets', title: 'À prévoir', lines: nonEmpty(v.bring) }, sign] };
  }
}
