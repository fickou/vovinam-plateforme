import { describe, expect, it } from 'vitest';
import { pageOf } from './pageOf';

const items = Array.from({ length: 45 }, (_, i) => i);

describe('pagination', () => {
  it('découpe par 20', () => expect(pageOf(items, 3, 20)).toMatchObject({ pages: 3, rows: [40, 41, 42, 43, 44] }));
  it('revient à la dernière page si la demandée n’existe plus', () => expect(pageOf(items, 9, 20).current).toBe(3));
  it('accepte une liste vide', () => expect(pageOf([], 1, 20)).toMatchObject({ pages: 1, rows: [] }));
});
