import type { AccessRequest } from '../types';

export type Errors = Record<string, string>;
const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

export function validateRequest(r: AccessRequest): Errors {
  const errors: Errors = {};
  if (!r.firstName.trim()) errors.firstName = 'Le prénom est obligatoire';
  if (!r.lastName.trim()) errors.lastName = 'Le nom est obligatoire';
  if (!isEmail(r.email)) errors.email = 'Adresse email invalide';
  return errors;
}

export function validatePassword(password: string, confirmation: string): Errors {
  const errors: Errors = {};
  if (password.length < 6) errors.password = '6 caractères minimum';
  if (password !== confirmation) errors.confirmation = 'Les mots de passe ne correspondent pas';
  return errors;
}
