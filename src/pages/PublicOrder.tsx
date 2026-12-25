import { useCallback, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Alert, inputClass, Label } from '../components/Modal';
import { Button, Card, StateView } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { services } from '../services';
import { date, money, today } from './format';

export function PublicOrder() {
  const { id = '' } = useParams();
  // enveloppé dans un objet : « campagne absente » ne doit pas ressembler à « en chargement »
  const fetcher = useCallback(async () => ({ campaign: await services.orders.publicCampaign(id) }), [id]);
  const { data, error, reload } = useLoad(fetcher);
  const [quantity, setQuantity] = useState(1);
  const [failure, setFailure] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const home = <Link className="underline" to="/">Retour à l’accueil</Link>;
  if (error) return <StateView title={error} action={<Button onClick={reload}>Réessayer</Button>} />;
  if (!data) return <StateView title="Chargement…" />;
  const c = data.campaign;
  if (!c) return <StateView title="Campagne indisponible : elle n’existe pas ou n’est plus active." action={home} />;
  if (c.deadline < today()) return <StateView title="Campagne terminée : la date limite de commande est dépassée." action={home} />;
  if (sent) return <StateView title="Votre commande a bien été enregistrée." action={home} />;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) ?? '').trim();
    const form = { firstName: text('firstName'), lastName: text('lastName'), phone: text('phone'), size: text('size'), quantity, notes: text('notes') };
    if (!form.firstName || !form.lastName || !form.phone) return setFailure('Le nom, le prénom et le téléphone sont obligatoires.');
    setBusy(true);
    try {
      await services.orders.placeOrder(id, form);
      setSent(true);
    } catch (err) {
      setFailure((err as { message: string }).message);
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-vitrine-page p-4 font-vitrine text-ink">
      <div className="mx-auto max-w-4xl space-y-4">
        <Link to="/" className="flex items-center gap-2 font-display text-lg"><img src="/logo.png" alt="" width={36} height={36} /> Vovinam UGB</Link>
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-3">
            {c.image && <img src={c.image} alt={c.title} className="w-full rounded-xl object-cover" />}
            <h1 className="font-display text-3xl">{c.title}</h1>
            <p className="text-ink-soft">{c.description}</p>
            <p>Prix unitaire : <strong>{money(c.price)}</strong><br />Date limite : {date(c.deadline)}</p>
          </div>
          <Card>
            <form onSubmit={submit} className="space-y-3">
              <h2 className="font-semibold">Votre commande</h2>
              <Label text="Nom"><input className={inputClass} name="lastName" autoComplete="family-name" maxLength={80} required /></Label>
              <Label text="Prénom"><input className={inputClass} name="firstName" autoComplete="given-name" maxLength={80} required /></Label>
              <Label text="Téléphone"><input className={inputClass} name="phone" type="tel" autoComplete="tel" maxLength={20} required placeholder="77 000 00 00" /></Label>
              <Label text="Taille">
                <select className={inputClass} name="size" required defaultValue="">
                  <option value="" disabled>Choisir une taille</option>
                  {c.sizes.map((s) => <option key={s}>{s}</option>)}
                </select>
              </Label>
              <div className="text-sm font-semibold">Quantité (1 à 10)
                <div className="mt-1 flex items-center gap-3">
                  <Button variant="outline" aria-label="Diminuer" disabled={quantity <= 1} onClick={() => setQuantity(quantity - 1)}>−</Button>
                  <span aria-live="polite">{quantity}</span>
                  <Button variant="outline" aria-label="Augmenter" disabled={quantity >= 10} onClick={() => setQuantity(quantity + 1)}>+</Button>
                </div>
              </div>
              <Label text="Remarques (facultatif)"><textarea className={inputClass} name="notes" maxLength={500} /></Label>
              <p className="text-lg">Total : <strong>{money(c.price * quantity)}</strong></p>
              <Alert text={failure} />
              <Button type="submit" disabled={busy}>Confirmer la commande</Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
