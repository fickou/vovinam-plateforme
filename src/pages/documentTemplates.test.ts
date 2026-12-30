import { describe, expect, it } from 'vitest';
import { build, defaults, kinds, pairs } from './documentTemplates';

describe('documents', () => {
  it('découpe « titre : texte » au premier deux-points', () => {
    expect(pairs('Heure : 18h : salle\n\nLibre')).toEqual([['Heure', '18h : salle'], ['Libre', '']]);
  });
  it('construit les six documents A4', () => {
    for (const kind of kinds) if (kind !== 'Carte d’accès') expect(build(kind, defaults(kind)).blocks.length).toBeGreaterThan(0);
  });
  it('n’affiche Wave que si le numéro est renseigné', () => {
    expect(JSON.stringify(build('Rappel', defaults('Rappel')))).not.toContain('Paiement Wave');
    expect(JSON.stringify(build('Rappel', defaults('Rappel'), 'X · 77'))).toContain('X · 77');
  });
});
