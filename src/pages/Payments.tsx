import { useState, type FormEvent } from 'react';
import { access } from '../auth/permissions';
import { Alert, inputClass, Label, Modal } from '../components/Modal';
import { Badge, Button, Card, StateView } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { services } from '../services';
import { methods, type Method, type Payment } from '../services/finance.types';
import type { Role } from '../types';
import { date, money, monthNames, seasonMonths, today } from './format';
import { readImage } from './readImage';

const fetchAll = async () => {
  const [payments, members, seasons] = await Promise.all([services.payments.list(), services.members.list(), services.seasons.list()]);
  return { payments, members, season: seasons.find((s) => s.active) };
};

export function Payments({ role }: { role: Role }) {
  const { data, error, reload } = useLoad(fetchAll);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [dialog, setDialog] = useState<'manual' | 'wave' | null>(null);
  const [type, setType] = useState<Payment['type']>('monthly');
  const [memberId, setMemberId] = useState('');
  const [failure, setFailure] = useState('');
  const canWrite = access(role, 'finance') === 'write';

  if (error) return <StateView title={error} action={<Button onClick={reload}>Réessayer</Button>} />;
  if (!data) return <StateView title="Chargement…" />;
  const { season, members } = data;
  if (!season) return <StateView title="Aucune saison active." />;
  const name = (id: string) => { const m = members.find((x) => x.id === id); return m ? `${m.firstName} ${m.lastName}` : '—'; };
  const all = data.payments.filter((p) => p.seasonId === season.id);
  const valid = all.filter((p) => p.status === 'validated');
  const pending = all.filter((p) => p.status === 'pending');
  const sum = (list: Payment[]) => list.reduce((total, p) => total + p.amount, 0);
  const shown = all.filter((p) => (!status || p.status === status) && name(p.memberId).toLowerCase().includes(query.trim().toLowerCase()));
  const open = (kind: 'manual' | 'wave') => { setFailure(''); setType('monthly'); setMemberId(''); setDialog(kind); };

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!season) return;
    const f = new FormData(e.currentTarget);
    const months = type === 'monthly' ? f.getAll('months').map(Number) : [undefined];
    if (months.length === 0) return setFailure('Choisissez au moins un mois.');
    try {
      const wave = dialog === 'wave';
      const proof = wave ? await readImage(f.get('proof') as File) : '';
      // le montant saisi s'applique à chaque mois coché
      await services.payments.add(months.map((month) => ({
        memberId, seasonId: season.id, type, month, amount: Number(f.get('amount')),
        method: wave ? 'wave' as const : String(f.get('method')) as Method,
        date: String(f.get('date')), status: wave ? 'pending' as const : 'validated' as const,
        proof, notes: String(f.get('notes') ?? ''),
      })));
      setDialog(null);
      setFailure('');
      reload();
    } catch (err) {
      setFailure((err as { message: string }).message);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Paiements</h1>
        {canWrite && <div className="flex gap-2"><Button variant="outline" onClick={() => open('wave')}>Payer avec Wave</Button><Button onClick={() => open('manual')}>Nouveau paiement</Button></div>}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Card><p className="text-sm">Encaissé (validé)</p><p className="text-2xl font-bold">{money(sum(valid))}</p></Card>
        <Card><p className="text-sm">En attente de validation</p><p className="text-2xl font-bold">{pending.length}</p><p className="text-xs">{money(sum(pending))}</p></Card>
        <Card><p className="text-sm">Paiements enregistrés</p><p className="text-2xl font-bold">{all.length}</p></Card>
      </div>
      <div className="flex flex-wrap gap-2">
        <input className="rounded-md border border-line px-3 py-2 text-sm" placeholder="Rechercher un membre…" aria-label="Rechercher" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select className="rounded-md border border-line px-3 py-2 text-sm" aria-label="Statut" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Tous</option><option value="validated">Validés</option><option value="pending">En attente</option>
        </select>
      </div>
      {shown.length === 0 ? <StateView title={all.length === 0 ? 'Aucun paiement.' : 'Aucun résultat.'} /> : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full whitespace-nowrap text-left text-sm">
              <thead><tr className="text-ink-muted">{['Membre', 'Type', 'Mois', 'Montant', 'Méthode', 'Date', 'Statut', 'Preuve', ''].map((h) => <th key={h} className="p-2">{h}</th>)}</tr></thead>
              <tbody>
                {shown.map((p) => (
                  <tr key={p.id} className="border-t border-line">
                    <td className="p-2 font-semibold">{name(p.memberId)}</td>
                    <td className="p-2">{p.type === 'monthly' ? 'Mensuelle' : 'Inscription'}</td>
                    <td className="p-2">{p.month ? monthNames[p.month - 1] : '—'}</td>
                    <td className="p-2">{money(p.amount)}</td><td className="p-2">{methods[p.method]}</td><td className="p-2">{date(p.date)}</td>
                    <td className="p-2"><Badge tone={p.status === 'validated' ? 'success' : 'pending'}>{p.status === 'validated' ? 'Validé' : 'En attente'}</Badge></td>
                    <td className="p-2">{p.proof ? <a className="underline" href={p.proof} download="preuve">Voir</a> : '—'}</td>
                    <td className="space-x-3 p-2">
                      {canWrite && <>
                        <button type="button" className="underline" onClick={async () => { await services.payments.setStatus(p.id, p.status === 'validated' ? 'pending' : 'validated'); reload(); }}>{p.status === 'validated' ? 'Invalider' : 'Valider'}</button>
                        <button type="button" className="text-danger underline" onClick={async () => { if (window.confirm('Supprimer ce paiement ?')) { await services.payments.remove(p.id); reload(); } }}>Supprimer</button>
                      </>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      {dialog && (
        <Modal title={dialog === 'wave' ? 'Payer avec Wave' : 'Nouveau paiement'} onClose={() => setDialog(null)}>
          <form onSubmit={submit} className="space-y-3">
            {dialog === 'wave' && <p className="rounded-md bg-vitrine-sand p-3 text-sm">Compte Wave du club (démo) : 77 000 00 00. Le paiement reste en attente jusqu’à validation.</p>}
            <Label text="Membre *">
              <select className={inputClass} required value={memberId} onChange={(e) => setMemberId(e.target.value)}>
                <option value="" disabled>Choisir un membre</option>
                {members.map((m) => <option key={m.id} value={m.id}>{m.firstName} {m.lastName}</option>)}
              </select>
            </Label>
            <Label text="Type de paiement">
              <select className={inputClass} value={type} onChange={(e) => setType(e.target.value as Payment['type'])}>
                <option value="monthly">Mensuelle</option><option value="registration">Inscription</option>
              </select>
            </Label>
            {type === 'monthly' && (
              <fieldset className="grid grid-cols-2 gap-1 text-sm sm:grid-cols-4">
                <legend className="font-semibold">Mois concernés</legend>
                {seasonMonths(season.start, season.end).map((m) => {
                  const taken = all.some((p) => p.memberId === memberId && p.month === m);
                  return <label key={`${memberId}-${m}`} className="flex gap-1"><input type="checkbox" name="months" value={m} disabled={taken} />{monthNames[m - 1]}{taken && ' · saisi'}</label>;
                })}
              </fieldset>
            )}
            <Label text={type === 'monthly' ? 'Montant par mois (FCFA) *' : 'Montant (FCFA) *'}>
              <input key={type} className={inputClass} name="amount" type="number" min={1} max={500000} step={1} required defaultValue={type === 'monthly' ? season.monthlyFee : season.registrationFee} />
            </Label>
            {dialog === 'manual' ? (
              <>
                <Label text="Méthode"><select className={inputClass} name="method">{Object.entries(methods).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Label>
                <Label text="Notes (facultatif)"><input className={inputClass} name="notes" /></Label>
              </>
            ) : <Label text="Capture du paiement (JPG ou PNG) *"><input className={inputClass} name="proof" type="file" accept="image/png,image/jpeg" required /></Label>}
            <Label text="Date du paiement"><input className={inputClass} name="date" type="date" defaultValue={today()} required /></Label>
            <Alert text={failure} />
            <Button type="submit">Enregistrer le paiement</Button>
          </form>
        </Modal>
      )}
    </div>
  );
}
