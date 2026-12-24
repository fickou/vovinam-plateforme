import { describe, expect, it } from 'vitest';
import { validatePassword, validateRequest } from './validation';

describe('validation', () => {
  it('accepte une demande sans téléphone', () => {
    expect(validateRequest({ firstName: 'Awa', lastName: 'Diop', email: 'awa@exemple.sn' })).toEqual({});
  });
  it('refuse les champs vides et un email invalide', () => {
    const errors = validateRequest({ firstName: ' ', lastName: '', email: 'awa' });
    expect(Object.keys(errors)).toEqual(['firstName', 'lastName', 'email']);
  });
  it('refuse deux mots de passe différents', () => {
    expect(validatePassword('secret1', 'secret2').confirmation).toBeDefined();
  });
  it('refuse un mot de passe trop court', () => {
    expect(validatePassword('abc', 'abc').password).toBeDefined();
  });
});
