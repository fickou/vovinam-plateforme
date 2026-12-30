import { useState, type FormEvent } from 'react';
import { AuthLayout, Field } from '../components/AuthLayout';
import { Button } from '../components/ui';
import { validateRequest, type Errors } from '../auth/validation';
import { services } from '../services';
import type { ServiceError } from '../types';

export function RequestAccess() {
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<'received' | 'invited' | 'exists' | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const text = (key: string) => String(data.get(key) ?? '').trim();
    const request = { firstName: text('firstName'), lastName: text('lastName'), email: text('email'), phone: text('phone') };
    const found = validateRequest(request);
    setErrors(found);
    setFailure('');
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    try {
      setSent(await services.auth.requestAccess(request));
    } catch (err) {
      setFailure((err as ServiceError).message);
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    const message = {
      received: ['Demande envoyée', 'Votre demande a bien été enregistrée. Un administrateur la traitera prochainement.'],
      invited: ['Vous êtes déjà inscrit', 'Votre adresse existe déjà au club : un lien pour activer votre compte vient de vous être envoyé. Pensez aux indésirables.'],
      exists: ['Votre compte existe', 'Un compte actif utilise déjà cette adresse. Connectez-vous, ou utilisez « Mot de passe oublié ».'],
    }[sent];
    return (
      <AuthLayout title={message[0]} intro="">
        <p role="status" className="rounded-md bg-success-subtle p-3 text-sm text-success">{message[1]}</p>
      </AuthLayout>
    );
  }
  return (
    <AuthLayout title="Demander un accès" intro="Votre demande sera examinée par un administrateur du club." tabs>
      <form onSubmit={submit} noValidate className="flex flex-col gap-3">
        {failure && <p role="alert" className="rounded-md bg-danger-subtle p-3 text-sm text-danger">{failure}</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Prénom" name="firstName" autoComplete="given-name" error={errors.firstName} />
          <Field label="Nom" name="lastName" autoComplete="family-name" error={errors.lastName} />
        </div>
        <Field label="Email" name="email" type="email" autoComplete="email" placeholder="adresse@exemple.sn" error={errors.email} />
        <Field label="Téléphone" name="phone" type="tel" autoComplete="tel" placeholder="77 000 00 00" hint="Facultatif" />
        <p className="text-xs text-ink-soft">Après validation, vous recevrez un lien pour définir votre mot de passe.</p>
        <Button type="submit" disabled={busy}>{busy ? 'Envoi…' : 'Envoyer la demande'}</Button>
      </form>
    </AuthLayout>
  );
}
