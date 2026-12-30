import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout, Field } from '../components/AuthLayout';
import { Button } from '../components/ui';
import { validatePassword, type Errors } from '../auth/validation';
import { services } from '../services';
import { initialLink } from '../services/supabase/authLink';
import type { ServiceError } from '../types';

export function SetPassword() {
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const password = String(data.get('password'));
    const found = validatePassword(password, String(data.get('confirmation')));
    setErrors(found);
    setFailure('');
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    try {
      await services.auth.setPassword(password);
      navigate('/connexion');
    } catch (err) {
      setFailure((err as ServiceError).message);
      setBusy(false);
    }
  }

  if (initialLink.error) {
    return (
      <AuthLayout title="Lien invalide" intro="Le mot de passe n’a pas été modifié.">
        <p role="alert" className="rounded-md bg-danger-subtle p-3 text-sm text-danger">{initialLink.error}</p>
        <Link to="/mot-de-passe-oublie" className="text-center text-sm font-semibold text-secondary">Recevoir un nouveau lien</Link>
      </AuthLayout>
    );
  }
  return (
    <AuthLayout title="Définir votre mot de passe" intro="Choisissez un mot de passe pour finaliser votre compte.">
      <form onSubmit={submit} noValidate className="flex flex-col gap-3">
        {failure && <p role="alert" className="rounded-md bg-danger-subtle p-3 text-sm text-danger">{failure}</p>}
        <Field label="Nouveau mot de passe" name="password" type="password" autoComplete="new-password" hint="8 caractères minimum" error={errors.password} />
        <Field label="Confirmation" name="confirmation" type="password" autoComplete="new-password" error={errors.confirmation} />
        <Button type="submit" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer le mot de passe'}</Button>
      </form>
    </AuthLayout>
  );
}
