import type { Services } from './contracts';
import { createMockServices, type Scenario } from './mock';
import { createSupabaseAuth } from './supabase/auth';
import { createSupabase } from './supabase/client';
import { createSupabaseClub } from './supabase/club';
import { createSupabaseFinance } from './supabase/finance';
import { createSupabaseMe } from './supabase/me';
import { listenToChanges } from './supabase/realtime';
import { createSupabaseRecords } from './supabase/records';
import { createSupabaseOrders } from './supabase/orders';
import { createSupabaseSite } from './supabase/site';
import { createSupabaseUsers } from './supabase/users';

let scenario: Scenario = 'normal';
export const getScenario = () => scenario;
export const setScenario = (s: Scenario) => { scenario = s; };

const source = import.meta.env.VITE_DATA_SOURCE ?? 'mock';
if (source !== 'mock' && source !== 'supabase') throw new Error(`Source de données inconnue : ${source}`);
export const isMock = source === 'mock';

/** Une seule source par mode : les écrans ne connaissent que les contrats. */
function build(): Services {
  const mock = createMockServices(getScenario);
  if (isMock) return mock;
  const db = createSupabase();
  listenToChanges(db);
  const auth = createSupabaseAuth(db, async (user) => {
    // les domaines encore fictifs suivent le rôle réel
    if (user) await mock.auth.switchRole(user.role);
    else await mock.auth.signOut();
  });
  return { ...mock, auth, users: createSupabaseUsers(db), ...createSupabaseClub(db), ...createSupabaseFinance(db), ...createSupabaseMe(db), ...createSupabaseRecords(db),
    orders: createSupabaseOrders(db), site: createSupabaseSite(db) };
}

export const services = build();
