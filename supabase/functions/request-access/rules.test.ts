import { describe, expect, it } from 'vitest';
import { exact, parseRequest } from './rules';

describe('demande d’accès', () => {
  it('normalise l’adresse', () => expect(parseRequest({ firstName: 'A', lastName: 'B', email: ' A@B.sn ' })?.email).toBe('a@b.sn'));
  it('refuse une saisie incomplète', () => expect(parseRequest({ firstName: 'A', email: 'a@b.sn' })).toBeNull());
  it('neutralise les jokers', () => expect(exact('a_b%@x.sn')).toBe('a\\_b\\%@x.sn'));
});
