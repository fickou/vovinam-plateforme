import { useCallback, useEffect, useState } from 'react';
import { subscribe } from '../services/live';

/**
 * Charge des données ; `fetcher` doit être stable (déclaré hors du composant).
 * `live: false` pour les formulaires : un rafraîchissement écraserait la saisie en cours.
 */
export function useLoad<T>(fetcher: () => Promise<T>, live = true) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const reload = useCallback(() => {
    setError('');
    fetcher().then(setData).catch((e: { message: string }) => setError(e.message));
  }, [fetcher]);
  useEffect(reload, [reload]);
  useEffect(() => {
    if (!live) return;
    // en arrière-plan : en cas d'échec, on garde ce qui est affiché
    return subscribe(() => { fetcher().then((next) => { setData(next); setError(''); }).catch(() => {}); });
  }, [fetcher, live]);
  return { data, error, reload };
}
