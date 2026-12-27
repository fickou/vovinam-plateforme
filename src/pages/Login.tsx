import { Link } from 'react-router-dom';
import { useState, type FormEvent } from 'react';
import { AuthLayout, Field } from '../components/AuthLayout';
import { Button } from '../components/ui';
import { isMock, services } from '../services';
import type { ServiceError, User } from '../types';

export function Login({ onUser }: { onUser: (u: User) => void }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setBusy(true);
    setError('');
    try {
      onUser(await services.auth.signIn(String(data.get('email')), String(data.get('password'))));
    } catch (err) {
      setError((err as ServiceError).message);
      setBusy(false);
    }
  }

  return (
    <AuthLayout title="Connexion" intro="Accédez à votre espace avec votre adresse email." tabs>
      <form onSubmit={submit} className="flex flex-col gap-3">
        {error && <p role="alert" className="rounded-md bg-danger-subtle p-3 text-sm text-danger">{error}</p>}
        <Field label="Email" name="email" type="email" autoComplete="email" placeholder="prenom.nom@exemple.sn" required />
        <Field label="Mot de passe" name="password" type="password" autoComplete="current-password" required />
        <Link to="/mot-de-passe-oublie" className="self-end text-sm text-secondary">Mot de passe oublié ?</Link>
        <Button type="submit" disabled={busy}>{busy ? 'Connexion…' : 'Se connecter'}</Button>
        {isMock && <p className="text-xs text-ink-muted">Démo : admin@demo.sn, treasurer@demo.sn, coach@demo.sn ou member@demo.sn, mot de passe demo1234.</p>}
      </form>
    </AuthLayout>
  );
}
