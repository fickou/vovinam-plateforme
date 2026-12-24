import { describe, expect, it } from 'vitest';
import { money, seasonMonths } from './format';

describe('formats', () => {
  it('sépare les milliers', () => expect(money(10000)).toBe('10 000 FCFA'));
  it('couvre décembre à juillet', () => expect(seasonMonths('2026-12-01', '2027-07-31')).toEqual([12, 1, 2, 3, 4, 5, 6, 7]));
});
