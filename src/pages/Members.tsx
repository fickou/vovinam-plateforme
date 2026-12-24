import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, Card, StateView } from '../components/ui';
import { services } from '../services';
import type { Member, ServiceError } from '../types';

const statusLabels: Record<Member['status'], string> = {
  active: 'Actif', new: 'Nouveau', suspended: 'Suspendu', former: 'Ancien',
};

/** Démonstration des états ; l'écran P08 complet arrive au lot 4. */
export function Members() {
  const [data, setData] = useState<Member[] | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setData(null);
    setError('');
    services.members.list().then(setData).catch((e: ServiceError) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  if (error) return <StateView title={error} action={<Button onClick={load}>Réessayer</Button>} />;
  if (!data) return <StateView title="Chargement…" />;
  if (data.length === 0) return <StateView title="Aucun membre pour le moment." />;
  return (
    <div className="space-y-3">
      <h1 className="text-3xl font-bold">Membres</h1>
      {data.map((m) => (
        <Card key={m.id}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold">{m.firstName} {m.lastName}</p>
              <p className="font-mono text-xs text-ink-muted">{m.memberNumber} · {m.grade}</p>
            </div>
            <Badge tone={m.status === 'active' ? 'success' : 'pending'}>{statusLabels[m.status]}</Badge>
          </div>
        </Card>
      ))}
    </div>
  );
}
