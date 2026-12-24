/** Modèles de documents. Les textes sont des exemples, à remplacer par les contenus officiels. */
export interface Fields { firstName: string; lastName: string; grade: string; number: string; season: string; month: string; amount: string; deadline: string }

export const kinds = ['Carte d’accès', 'Rappel', 'Renouvellement', 'Règlement', 'Principes', 'Programme', 'Passage'] as const;
export type Kind = (typeof kinds)[number];

export function content(kind: Kind, f: Fields): { title: string; lines: string[] } {
  const name = `${f.firstName || 'Prénom'} ${f.lastName || 'NOM'}`;
  const season = f.season || '2026-2027';
  switch (kind) {
    case 'Carte d’accès':
      return { title: 'CARTE DE MEMBRE', lines: [name, `Ceinture : ${f.grade || '—'}`, `Matricule : ${f.number || '—'}`, `Saison ${season}`, `Valide jusqu’au ${f.deadline || '31/07/2027'}`] };
    case 'Rappel':
      return { title: 'RAPPEL DE COTISATION', lines: [`Bonjour ${name},`, `Votre cotisation du mois de ${f.month || 'décembre'}, soit ${f.amount || '1 000'} FCFA, reste à régler.`, `Merci de la régler avant le ${f.deadline || '…'}.`] };
    case 'Renouvellement':
      return { title: 'RENOUVELLEMENT D’ADHÉSION', lines: [`Bonjour ${name},`, `La saison ${season} approche. Le total de la saison est de ${f.amount || '10 000'} FCFA.`, `Merci de renouveler votre adhésion avant le ${f.deadline || '…'}.`] };
    case 'Règlement':
      return { title: 'RÈGLEMENT INTÉRIEUR', lines: [`Saison ${season}`, 'Article 1 — Assiduité : présence régulière aux séances.', 'Article 2 — Respect : saluer le maître et les partenaires.', 'Article 3 — Tenue : uniforme propre et complet.'] };
    case 'Principes':
      return { title: 'PRINCIPES DU VOVINAM', lines: ['Être fort pour être utile.', 'Texte officiel des dix principes à insérer ici.'] };
    case 'Programme':
      return { title: 'PROGRAMME D’ENTRAÎNEMENT', lines: [`Saison ${season}`, 'Lundi : 18h00 à 20h00', 'Mercredi : 18h00 à 20h00', 'Vendredi : 18h00 à 20h00'] };
    case 'Passage':
      return { title: 'CONVOCATION AU PASSAGE DE GRADE', lines: [`${name}, vous êtes convoqué au passage de grade.`, `Date : ${f.deadline || '…'}`, 'Présentez-vous en tenue complète.'] };
  }
}
