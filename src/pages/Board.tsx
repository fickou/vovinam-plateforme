import { MobileList } from '../components/MobileList';
import { useState, type FormEvent } from 'react';
import { access } from '../auth/permissions';
import { RowMenu } from '../components/RowMenu';
import { Alert, inputClass, Label, Modal, ModalFooter } from '../components/Modal';
import { Button, PageHeader, StateView } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { services } from '../services';
import { positions } from '../services/club.types';
import type { Role } from '../types';

const fetchBoard = async () => {
  const [posts, seasons, members] = await Promise.all([services.board.list(), services.seasons.list(), services.members.list()]);
  return { posts, seasons, members };
};
const rank = (position: string) => { const i = (positions as readonly string[]).indexOf(position); return i < 0 ? positions.length : i; };

export function Board({ role }: { role: Role }) {
  const { data, error, reload } = useLoad(fetchBoard);
  const [selected, setSelected] = useState('');
  const [open, setOpen] = useState(false);
  const [failure, setFailure] = useState('');
  const canWrite = access(role, 'club') === 'write';

  if (error) return <StateView title={error} action={<Button onClick={reload}>Réessayer</Button>} />;
  if (!data) return <StateView title="Chargement…" />;
  const seasonId = selected || (data.seasons.find((s) => s.active)?.id ?? data.seasons[0]?.id ?? '');
  const posts = data.posts.filter((p) => p.seasonId === seasonId).sort((a, b) => rank(a.position) - rank(b.position));

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      await services.board.nominate({ seasonId, memberId: String(f.get('memberId')), position: String(f.get('position')) });
      setOpen(false);
      setFailure('');
      reload();
    } catch (err) {
      setFailure((err as { message: string }).message);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Bureau du Club" subtitle="Organigramme exécutif par saison, trié par ordre hiérarchique.">
        <select className="field" aria-label="Saison" value={seasonId} onChange={(e) => setSelected(e.target.value)}>
          {data.seasons.map((s) => <option key={s.id} value={s.id}>{s.name}{s.active ? ' (active)' : ''}</option>)}
        </select>
        <Button variant="outline" onClick={() => window.print()}>Imprimer l’organigramme</Button>
        {canWrite && seasonId && <Button onClick={() => { setFailure(''); setOpen(true); }}>Nommer un membre</Button>}
      </PageHeader>
      {posts.length === 0 ? <StateView title="Aucun poste attribué pour cette saison." /> : (
        <div>
          <MobileList items={posts.map((p) => {
  const m = data.members.find((x) => x.id === p.memberId);
  return {
    key: p.id, lead: <span className="flex h-8 w-8 shrink-0 items-center justify-center self-center rounded-full bg-secondary-subtle font-mono text-xs text-secondary">{rank(p.position) + 1}</span>,
    title: p.position, lines: [m ? `${m.firstName} ${m.lastName} · ${m.phone || '—'}` : '—'],
    aside: canWrite && <RowMenu label={`Actions pour ${p.position}`} items={[{ label: 'Retirer du bureau', danger: true, onSelect: async () => { if (window.confirm(`Retirer ${p.position} ?`)) { await services.board.remove(p.id); reload(); } } }]} />,
  };
})} />
          <div className="table-card max-sm:hidden">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead><tr>{['Rang', 'Poste', 'Membre', 'Téléphone', 'Saison', ''].map((h) => <th key={h}>{h}</th>)}</tr></thead>
                <tbody>{posts.map((p) => {
                  const m = data.members.find((x) => x.id === p.memberId);
                  return (
                    <tr key={p.id}>
                      <td><span className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary-subtle font-mono text-xs text-secondary">{rank(p.position) + 1}</span></td>
                      <td className="font-semibold !text-ink">{p.position}</td>
                      <td>{m ? `${m.firstName} ${m.lastName}` : '—'}</td><td className="font-mono text-xs">{m?.phone || '—'}</td>
                      <td>{data.seasons.find((s) => s.id === p.seasonId)?.name}</td>
                      <td>{canWrite && <RowMenu label={`Actions pour ${p.position}`} items={[{ label: 'Retirer du bureau', danger: true, onSelect: async () => { if (window.confirm(`Retirer ${p.position} ?`)) { await services.board.remove(p.id); reload(); } } }]} />}</td>
                    </tr>
                  );
                })}</tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      {open && (
        <Modal title="Nommer un membre" onClose={() => setOpen(false)}>
          <form onSubmit={submit} className="space-y-3">
            <Label text="Membre *">
              <select className={inputClass} name="memberId" required defaultValue="">
                <option value="" disabled>Choisir un membre</option>
                {data.members.filter((m) => m.status !== 'former').map((m) => <option key={m.id} value={m.id}>{m.firstName} {m.lastName}</option>)}
              </select>
            </Label>
            <Label text="Poste *">
              <select className={inputClass} name="position" required defaultValue="">
                <option value="" disabled>Choisir un poste</option>
                {positions.map((p) => <option key={p}>{p}</option>)}
              </select>
            </Label>
            <Alert text={failure} />
            <ModalFooter><Button variant="outline" onClick={() => setOpen(false)}>Annuler</Button><Button type="submit">Nommer</Button></ModalFooter>
          </form>
        </Modal>
      )}
    </div>
  );
}
