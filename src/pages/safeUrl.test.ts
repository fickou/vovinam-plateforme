import { describe, expect, it } from 'vitest';
import { safeUrl } from './safeUrl';

describe('safeUrl', () => {
  it('accepte les liens internes et https', () => {
    expect(safeUrl('/connexion')).toBe('/connexion');
    expect(safeUrl('https://wa.me/221770000000')).toBe('https://wa.me/221770000000');
  });
  it('refuse les schémas dangereux', () => {
    expect(safeUrl('javascript:alert(1)')).toBe('#');
    expect(safeUrl('//exemple.com')).toBe('#');
  });
});
