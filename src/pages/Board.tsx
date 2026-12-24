import { useState, type FormEvent } from 'react';
import { access } from '../auth/permissions';
import { Alert, inputClass, Label, Modal } from '../components/Modal';
import { Button, Card, StateView } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { services } from '../services';
import { positions } from '../services/club.types';
import type { Role } from '../types';

const fetchBoard = async () => {
  const [posts, seasons, members] = await Promise.all([services.board.list(), services.seasons.list(), services.members.list()]);
  return { posts, seasons, members };
};
const rank = (position: string) => (positions as readonly string[]).indexOf(position);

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
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Bureau du Club</h1>
        <div className="flex gap-2 print:hidden">
          <Button variant="outline" onClick={() => window.print()}>Imprimer</Button>
          {canWrite && seasonId && <Button onClick={() => { setFailure(''); setOpen(true); }}>Nommer un membre</Button>}
        </div>
      </div>
      <select className="rounded-md border border-line px-3 py-2 text-sm" aria-label="Saison" value={seasonId} onChange={(e) => setSelected(e.target.value)}>
        {data.seasons.map((s) => <option key={s.id} value={s.id}>{s.name}{s.active ? ' (active)' : ''}</option>)}
      </select>
      {posts.length === 0 && <StateView title="Aucun poste attribué pour cette saison." />}
      {posts.map((p) => {
        const m = data.members.find((x) => x.id === p.memberId);
        return (
          <Card key={p.id}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p><span className="text-ink-muted">{rank(p.position) + 1}.</span> <strong>{p.position}</strong> · {m ? `${m.firstName} ${m.lastName} · ${m.phone}` : '—'}</p>
              {canWrite && <Button variant="outline" onClick={async () => { if (window.confirm(`Retirer ${p.position} ?`)) { await services.board.remove(p.id); reload(); } }}>Retirer</Button>}
            </div>
          </Card>
        );
      })}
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
            <Button type="submit">Nommer</Button>
          </form>
        </Modal>
      )}
    </div>
  );
}
