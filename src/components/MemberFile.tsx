import { useEffect, useState, type FormEvent } from 'react';
import { access } from '../auth/permissions';
import { services } from '../services';
import type { AccountProfile, Grade } from '../services/records.types';
import type { Member, Role } from '../types';
import { date, today } from '../pages/format';
import { GradeList } from './GradeList';
import { Alert, inputClass, Label, Modal } from './Modal';
import { Button } from './ui';

/** Dossier d'un pratiquant : compte (administrateurs) et historique des grades. */
export function MemberFile({ member, role, onClose }: { member: Member; role: Role; onClose: () => void }) {
  const [grades, setGrades] = useState<Grade[]>([]);
  const [account, setAccount] = useState<AccountProfile | null>(null);
  const [failure, setFailure] = useState('');
  const [notice, setNotice] = useState('');
  const canGrade = access(role, 'grades') === 'write';
  const canAccount = access(role, 'roles') === 'write';
  const report = (e: { message: string }) => { setNotice(''); setFailure(e.message); };

  useEffect(() => {
    services.records.grades(member.id).then(setGrades).catch(report);
    if (canAccount && member.userId) services.records.account(member.userId).then(setAccount).catch(report);
  }, [member.id, member.userId, canAccount]);

  async function addGrade(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    try {
      await services.records.addGrade(member.id, String(f.get('grade')).trim(), String(f.get('date')), String(f.get('note')));
      setGrades(await services.records.grades(member.id));
      setFailure('');
      setNotice('Grade enregistré.');
      form.reset();
    } catch (err) {
      report(err as { message: string });
    }
  }
  async function saveAccount(e: FormEvent) {
    e.preventDefault();
    if (!account) return;
    try {
      await services.records.saveAccount(account);
      setFailure('');
      setNotice('Profil modifié.');
    } catch (err) {
      report(err as { message: string });
    }
  }
  const field = (key: 'firstName' | 'lastName' | 'phone' | 'birthDate', label: string, type = 'text') => account && (
    <Label text={label}><input className={inputClass} type={type} value={account[key]} required={key === 'firstName' || key === 'lastName'}
      onChange={(e) => setAccount({ ...account, [key]: e.target.value })} /></Label>
  );

  return (
    <Modal title={`${member.firstName} ${member.lastName}`} subtitle={`Matricule ${member.memberNumber}`} onClose={onClose}>
      <div className="space-y-5">
        <Alert text={failure} />
        {notice && <p role="status" className="rounded-md bg-success-subtle p-3 text-sm text-success">{notice}</p>}
        <section>
          <h3 className="font-semibold">Grades</h3>
          <GradeList grades={grades} />
          {canGrade && (
            <form onSubmit={addGrade} className="mt-3 grid gap-3 sm:grid-cols-3">
              <Label text="Nouveau grade *"><input className={inputClass} name="grade" maxLength={40} required /></Label>
              <Label text="Date d’obtention *"><input className={inputClass} name="date" type="date" max={today()} defaultValue={today()} required /></Label>
              <Label text="Remarque"><input className={inputClass} name="note" maxLength={200} /></Label>
              <Button type="submit" variant="outline" className="sm:col-span-3">Ajouter le grade</Button>
            </form>
          )}
        </section>
        {canAccount && (
          <section className="border-t border-line pt-4">
            <h3 className="font-semibold">Compte</h3>
            {!account ? <p className="text-sm text-ink-muted">Aucun compte relié à cette fiche.</p> : (
              <form onSubmit={saveAccount} className="mt-2 grid gap-3 sm:grid-cols-2">
                <p className="text-sm text-ink-soft sm:col-span-2">{account.email} · {account.activatedAt ? `activé le ${date(account.activatedAt)}` : 'invitation non activée'}</p>
                {field('firstName', 'Prénom')}{field('lastName', 'Nom')}{field('phone', 'Téléphone', 'tel')}{field('birthDate', 'Date de naissance', 'date')}
                <Button type="submit" className="sm:col-span-2">Enregistrer le profil</Button>
              </form>
            )}
          </section>
        )}
      </div>
    </Modal>
  );
}
