import { useState, type FormEvent } from 'react';
import { access } from '../auth/permissions';
import { RowMenu, type MenuItem } from '../components/RowMenu';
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
  const [step, setStep] = useState<1 | 2>(1);
  const [fileName, setFileName] = useState('');
  const [summary, setSummary] = useState('');
  const [viewing, setViewing] = useState<{ payment: Payment; mode: 'details' | 'proof' | 'edit' } | null>(null);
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
  const open = (kind: 'manual' | 'wave') => { setFailure(''); setType('monthly'); setMemberId(''); setStep(1); setFileName(''); setDialog(kind); };

  /** Valide l'étape 1 du parcours Wave avant de demander la capture. */
  function next(form: HTMLFormElement) {
    if (!form.reportValidity()) return;
    const f = new FormData(form);
    const count = type === 'monthly' ? f.getAll('months').length : 1;
    if (count === 0) return setFailure('Choisissez au moins un mois.');
    setFailure('');
    setSummary(`${name(memberId)} · ${type === 'monthly' ? `${count} mensualité(s)` : 'Inscription'} · ${money(Number(f.get('amount')) * count)}`);
    setStep(2);
  }

  async function edit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!viewing) return;
    const f = new FormData(e.currentTarget);
    await services.payments.update(viewing.payment.id, {
      amount: Number(f.get('amount')), method: String(f.get('method')) as Method,
      date: String(f.get('date')), notes: String(f.get('notes')),
    });
    setViewing(null);
    reload();
  }

  const menu = (p: Payment): MenuItem[] => [
    ...(p.proof ? [{ label: 'Voir le justificatif', onSelect: () => setViewing({ payment: p, mode: 'proof' as const }) }] : []),
    { label: 'Modifier', onSelect: () => setViewing({ payment: p, mode: 'edit' }) },
    { label: 'Supprimer', danger: true, onSelect: async () => { if (window.confirm('Supprimer ce paiement ?')) { await services.payments.remove(p.id); reload(); } } },
  ];

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!season) return;
    if (dialog === 'wave' && step === 1) return next(e.currentTarget);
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
                    <td className="p-2"><button type="button" className="font-semibold underline-offset-2 hover:underline" onClick={() => setViewing({ payment: p, mode: 'details' })}>{name(p.memberId)}</button></td>
                    <td className="p-2">{p.type === 'monthly' ? 'Mensuelle' : 'Inscription'}</td>
                    <td className="p-2">{p.month ? monthNames[p.month - 1] : '—'}</td>
                    <td className="p-2">{money(p.amount)}</td><td className="p-2">{methods[p.method]}</td><td className="p-2">{date(p.date)}</td>
                    <td className="p-2"><Badge tone={p.status === 'validated' ? 'success' : 'pending'}>{p.status === 'validated' ? 'Validé' : 'En attente'}</Badge></td>
                    <td className="p-2">{p.proof ? <button type="button" className="underline" onClick={() => setViewing({ payment: p, mode: 'proof' })}>Voir</button> : '—'}</td>
                    <td className="space-x-3 p-2">
                      {canWrite && <>
                        <button type="button" className="underline" onClick={async () => { await services.payments.setStatus(p.id, p.status === 'validated' ? 'pending' : 'validated'); reload(); }}>{p.status === 'validated' ? 'Invalider' : 'Valider'}</button>
                        <RowMenu label={`Actions pour ${name(p.memberId)}`} items={menu(p)} />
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
            {dialog === 'wave' && <p className="text-sm text-ink-soft">Étape {step} sur 2 · {step === 1 ? 'Coordonnées et paiement' : 'Justificatif'}</p>}
            <div className={dialog === 'wave' && step === 2 ? 'hidden' : 'space-y-3'}>
            {dialog === 'wave' && (
              <div className="flex items-center gap-4 rounded-md bg-vitrine-sand p-3 text-sm">
                <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-md bg-raised text-ink-muted">QR Wave</div>
                <p>Compte Wave du club (démo)<br /><strong className="font-mono text-xl">77 000 00 00</strong><br />Envoyez le montant, puis ajoutez la capture à l’étape suivante.</p>
              </div>
            )}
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
            ) : null}
            <Label text="Date du paiement"><input className={inputClass} name="date" type="date" defaultValue={today()} required /></Label>
            </div>
            {dialog === 'wave' && step === 2 && (
              <div className="space-y-3">
                <p className="font-semibold">{summary}</p>
                <Label text="Capture d’écran Wave (JPG ou PNG, obligatoire)">
                  <input id="proof" className={inputClass} name="proof" type="file" accept="image/png,image/jpeg" required
                    onChange={(e) => setFileName(e.target.files?.[0]?.name ?? '')} />
                </Label>
                {fileName && <p className="text-sm">{fileName} <button type="button" className="underline" onClick={() => { (document.getElementById('proof') as HTMLInputElement).value = ''; setFileName(''); }}>Retirer</button></p>}
                <p className="text-sm text-ink-soft">Le paiement sera « En attente » jusqu’à sa validation par le trésorier ou un administrateur.</p>
              </div>
            )}
            <Alert text={failure} />
            <div className="flex gap-2">
              {dialog === 'wave' && step === 2 && <Button variant="outline" onClick={() => { setFailure(''); setFileName(''); setStep(1); }}>Retour</Button>}
              {dialog === 'wave' && step === 1
                ? <Button key="next" onClick={(e) => next(e.currentTarget.form!)}>Continuer</Button>
                : <Button key="send" type="submit">{dialog === 'wave' ? 'Envoyer pour validation' : 'Enregistrer le paiement'}</Button>}
            </div>
          </form>
        </Modal>
      )}
      {viewing && (
        <Modal key={viewing.mode} title={{ details: 'Détails', proof: 'Justificatif', edit: 'Modifier le paiement' }[viewing.mode]} onClose={() => setViewing(null)}>
          {viewing.mode === 'proof' && <img src={viewing.payment.proof} alt="Justificatif Wave" className="max-h-[70vh] w-full object-contain" />}
          {viewing.mode === 'details' && (
            <dl className="grid grid-cols-2 gap-2 text-sm">
              {[['Membre', name(viewing.payment.memberId)], ['Type', viewing.payment.type === 'monthly' ? 'Mensuelle' : 'Inscription'],
                ['Montant', money(viewing.payment.amount)], ['Méthode', methods[viewing.payment.method]], ['Date', date(viewing.payment.date)],
                ['Notes', viewing.payment.notes || '—']].map(([k, v]) => <div key={k} className="contents"><dt className="text-ink-muted">{k}</dt><dd>{v}</dd></div>)}
            </dl>
          )}
          {viewing.mode === 'edit' && (
            <form onSubmit={edit} className="space-y-3">
              <Label text="Montant (FCFA) *"><input className={inputClass} name="amount" type="number" min={1} max={500000} step={1} required defaultValue={viewing.payment.amount} /></Label>
              <Label text="Méthode"><select className={inputClass} name="method" defaultValue={viewing.payment.method}>{Object.entries(methods).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Label>
              <Label text="Date du paiement"><input className={inputClass} name="date" type="date" required defaultValue={viewing.payment.date} /></Label>
              <Label text="Notes"><input className={inputClass} name="notes" defaultValue={viewing.payment.notes} /></Label>
              <Button type="submit">Enregistrer</Button>
            </form>
          )}
        </Modal>
      )}
    </div>
  );
}
