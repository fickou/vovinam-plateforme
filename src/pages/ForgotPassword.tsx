import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout, Field } from '../components/AuthLayout';
import { Button } from '../components/ui';
import { services } from '../services';
import type { ServiceError } from '../types';

export function ForgotPassword() {
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get('email') ?? '').trim();
    setBusy(true);
    setFailure('');
    try {
      await services.auth.resetPassword(email);
      setSent(true);
    } catch (err) {
      setFailure((err as ServiceError).message);
    } finally {
      setBusy(false);
    }
  }

  const back = <Link to="/connexion" className="text-center text-sm font-semibold text-secondary">Retour à la connexion</Link>;
  if (sent) {
    return (
      <AuthLayout title="Vérifiez vos e-mails" intro="Le lien ne sert qu’une fois et expire.">
        {/* même message que le compte existe ou non */}
        <p role="status" className="rounded-md bg-success-subtle p-3 text-sm text-success">
          Si un compte existe pour cette adresse, un lien de réinitialisation vient de lui être envoyé. Pensez aux indésirables.
        </p>
        {back}
      </AuthLayout>
    );
  }
  return (
    <AuthLayout title="Mot de passe oublié" intro="Saisissez l’adresse de votre compte pour recevoir un lien.">
      <form onSubmit={submit} className="flex flex-col gap-3">
        {failure && <p role="alert" className="rounded-md bg-danger-subtle p-3 text-sm text-danger">{failure}</p>}
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Button type="submit" disabled={busy}>{busy ? 'Envoi…' : 'Envoyer le lien'}</Button>
      </form>
      {back}
    </AuthLayout>
  );
}
