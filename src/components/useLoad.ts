import { useCallback, useEffect, useState } from 'react';

/** Charge des données ; `fetcher` doit être stable (déclaré hors du composant). */
export function useLoad<T>(fetcher: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const reload = useCallback(() => {
    setError('');
    fetcher().then(setData).catch((e: { message: string }) => setError(e.message));
  }, [fetcher]);
  useEffect(reload, [reload]);
  return { data, error, reload };
}
