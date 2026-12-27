import { describe, expect, it } from 'vitest';
import { readAuthLink } from './authLink';

describe('lien reçu par e-mail', () => {
  it('envoie une invitation vers le mot de passe', () => expect(readAuthLink('#access_token=x&type=invite').needsPassword).toBe(true));
  it('signale un lien expiré', () => expect(readAuthLink('#error=access_denied&error_code=otp_expired').error).not.toBe(''));
  it('ignore les ancres de la vitrine', () => expect(readAuthLink('#contact')).toEqual({ needsPassword: false, error: '' }));
});
