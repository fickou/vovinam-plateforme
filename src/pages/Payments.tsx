import { Paginated } from '../components/Paginated';
import { useState, type FormEvent } from 'react';
import { access } from '../auth/permissions';
import { RowMenu, type MenuItem } from '../components/RowMenu';
import { WaveAccount } from '../components/WaveAccount';
import { Alert, inputClass, Label, Modal, ModalFooter } from '../components/Modal';
import { Badge, Button, PageHeader, Stat, StateView } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { services } from '../services';
import { methods, paymentTypes, type Method, type Payment } from '../services/finance.types';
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
    <div className="space-y-5">
      <PageHeader title="Paiements" subtitle="Encaissements de la saison active" add={canWrite ? { label: 'Nouveau paiement', onClick: () => open('manual') } : undefined}>
        {canWrite && <Button variant="outline" onClick={() => open('wave')}>Payer avec Wave</Button>}
      </PageHeader>
      <div className="grid grid-cols-3 rounded-lg border border-line bg-raised p-4 text-center sm:hidden">
        {([[String(sum(valid)), 'FCFA validés', ''], [String(pending.length), 'en attente', 'text-pending'], [String(all.length), 'paiements', '']] as const).map(([value, label, tone]) =>
          <p key={label}><span className={`block font-mono text-2xl font-bold ${tone}`}>{value}</span><span className="text-xs text-ink-muted">{label}</span></p>)}
      </div>
      <div className="grid gap-4 max-sm:hidden sm:grid-cols-3">
        <Stat label="Encaissé (validé)" value={money(sum(valid))} hint={`${valid.length} paiement(s) validé(s)`} />
        <Stat label="En attente de validation" value={pending.length} hint={`${money(sum(pending))} à vérifier`} />
        <Stat label="Paiements enregistrés" value={all.length} hint="Saison active" />
      </div>
      <div className="flex flex-wrap justify-between gap-3">
        <input className="field w-full sm:w-72" placeholder="Rechercher un membre…" aria-label="Rechercher" value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="flex gap-2" role="group" aria-label="Statut">
          {[['', 'Tous'], ['validated', 'Validés'], ['pending', 'En attente']].map(([value, label]) => (
            <button key={value} type="button" aria-pressed={status === value} onClick={() => setStatus(value)}
              className={`rounded-full border px-4 py-1.5 text-xs font-semibold ${status === value ? 'border-ink bg-ink text-white' : 'border-line-strong/70 bg-raised text-ink-soft'}`}>{label}</button>
          ))}
        </div>
      </div>
      {shown.length === 0 ? <StateView title={all.length === 0 ? 'Aucun paiement.' : 'Aucun résultat.'} /> : (
        <Paginated items={shown} resetKey={`${query}|${status}`}>
          {(rows) => (
            <>
            <ul className="space-y-3 sm:hidden">
              {rows.map((p) => (
                <li key={p.id} className="space-y-2 rounded-lg border border-line bg-raised p-4">
                  <div className="flex items-center justify-between gap-2"><p className="font-semibold">{name(p.memberId)}</p>
                    <Badge tone={p.status === 'validated' ? 'success' : 'pending'}>{p.status === 'validated' ? 'Validé' : 'En attente'}</Badge></div>
                  <p className="text-xs text-ink-soft">{p.month ? `Mensuelle · ${monthNames[p.month - 1]}` : paymentTypes[p.type]}</p>
                  <p className="font-mono text-2xl font-bold">{money(p.amount)}</p>
                  <p className="flex justify-between text-xs text-ink-muted"><span>{methods[p.method]} · {date(p.date)}</span>
                    {p.proof && <button type="button" className="text-secondary" onClick={() => setViewing({ payment: p, mode: 'proof' })}>Voir le justificatif</button>}</p>
                  {canWrite && (
                    <div className="flex items-center gap-3">
                      <Button className="flex-1" variant={p.status === 'pending' ? 'primary' : 'outline'}
                        onClick={async () => { await services.payments.setStatus(p.id, p.status === 'validated' ? 'pending' : 'validated'); reload(); }}>{p.status === 'validated' ? 'Invalider' : 'Valider'}</Button>
                      <RowMenu label={`Actions pour ${name(p.memberId)}`} items={menu(p)} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
            <div className="table-card max-sm:hidden">
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead><tr>{['Membre', 'Type', 'Mois', 'Montant', 'Méthode', 'Date', 'Statut', 'Preuve', 'Actions'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
                  <tbody>
                    {rows.map((p) => (
                      <tr key={p.id}>
                        <td><button type="button" className="hover:underline" onClick={() => setViewing({ payment: p, mode: 'details' })}>{name(p.memberId)}</button></td>
                        <td>{paymentTypes[p.type]}</td>
                        <td>{p.month ? monthNames[p.month - 1] : '—'}</td>
                        <td className="font-mono font-bold !text-ink">{money(p.amount)}</td><td>{methods[p.method]}</td><td>{date(p.date)}</td>
                        <td><Badge tone={p.status === 'validated' ? 'success' : 'pending'}>{p.status === 'validated' ? 'Validé' : 'En attente'}</Badge></td>
                        <td>{p.proof ? <button type="button" className="font-semibold text-secondary" onClick={() => setViewing({ payment: p, mode: 'proof' })}>Voir</button> : '—'}</td>
                        <td>
                          {canWrite && (
                            <span className="flex items-center gap-2">
                              <button type="button" onClick={async () => { await services.payments.setStatus(p.id, p.status === 'validated' ? 'pending' : 'validated'); reload(); }}
                                className={`h-9 w-24 rounded-md text-sm font-semibold text-ink ${p.status === 'pending' ? 'border border-line-strong/70' : ''}`}>{p.status === 'validated' ? 'Invalider' : 'Valider'}</button>
                              <RowMenu label={`Actions pour ${name(p.memberId)}`} items={menu(p)} />
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="table-foot">{shown.length} paiement(s)</p>
            </div>
            </>
          )}
        </Paginated>
      )}
      {dialog && (
        <Modal title={dialog === 'wave' ? 'Payer avec Wave' : 'Nouveau paiement'} onClose={() => setDialog(null)}>
          <form onSubmit={submit} className="space-y-3">
            {dialog === 'wave' && <p className="text-sm text-ink-soft">Étape {step} sur 2 · {step === 1 ? 'Coordonnées et paiement' : 'Justificatif'}</p>}
            <div className={dialog === 'wave' && step === 2 ? 'hidden' : 'space-y-3'}>
            {dialog === 'wave' && <WaveAccount />}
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
            <ModalFooter>
              {dialog === 'wave' && step === 2
                ? <Button variant="outline" onClick={() => { setFailure(''); setFileName(''); setStep(1); }}>Retour</Button>
                : <Button variant="outline" onClick={() => setDialog(null)}>Annuler</Button>}
              {dialog === 'wave' && step === 1
                ? <Button key="next" onClick={(e) => next(e.currentTarget.form!)}>Continuer</Button>
                : <Button key="send" type="submit">{dialog === 'wave' ? 'Envoyer pour validation' : 'Enregistrer le paiement'}</Button>}
            </ModalFooter>
          </form>
        </Modal>
      )}
      {viewing && (
        <Modal key={viewing.mode} title={{ details: 'Détails', proof: 'Justificatif', edit: 'Modifier le paiement' }[viewing.mode]} onClose={() => setViewing(null)}>
          {viewing.mode === 'proof' && <img src={viewing.payment.proof} alt="Justificatif Wave" className="max-h-[70vh] w-full object-contain" />}
          {viewing.mode === 'details' && (
            <dl className="grid grid-cols-2 gap-2 text-sm">
              {[['Membre', name(viewing.payment.memberId)], ['Type', paymentTypes[viewing.payment.type]],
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
