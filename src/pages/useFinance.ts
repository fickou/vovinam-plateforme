import { useState } from 'react';
import { useLoad } from '../components/useLoad';
import { services } from '../services';

const fetchAll = async () => {
  const [payments, operations, seasons, members] = await Promise.all([services.payments.list(), services.operations.list(), services.seasons.list(), services.members.list()]);
  return { payments, operations, seasons, members };
};

/** Données communes aux rapports : saison active par défaut. */
export function useFinance() {
  const state = useLoad(fetchAll);
  const [selected, select] = useState('');
  const season = state.data?.seasons.find((s) => s.id === selected) ?? state.data?.seasons.find((s) => s.active);
  return { ...state, season, select };
}
