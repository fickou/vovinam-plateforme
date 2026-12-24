import { describe, expect, it } from 'vitest';
import { toCsv } from './csv';

describe('toCsv', () => {
  it('neutralise les formules', () => expect(toCsv([['=1+1']])).toBe('"\'=1+1"'));
  it('échappe les guillemets et garde les nombres', () => expect(toCsv([['a"b', -5]])).toBe('"a""b";"-5"'));
});
