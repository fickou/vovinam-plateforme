import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { access } from './auth/permissions';
import { AppLayout } from './components/AppLayout';
import { ForgotPassword } from './pages/ForgotPassword';
import { Login } from './pages/Login';
import { Balance } from './pages/Balance';
import { Analytics } from './pages/Analytics';
import { Dashboard } from './pages/Dashboard';
import { Reports } from './pages/Reports';
import { Settings } from './pages/Settings';
import { Users } from './pages/Users';
import { Board } from './pages/Board';
import { Cotisations } from './pages/Cotisations';
import { Expenses } from './pages/Expenses';
import { Documents } from './pages/Documents';
import { GradeExam } from './pages/GradeExam';
import { Orders } from './pages/Orders';
import { PublicOrder } from './pages/PublicOrder';
import { Payments } from './pages/Payments';
import { Reminders } from './pages/Reminders';
import { Members } from './pages/Members';
import { MySpace } from './pages/MySpace';
import { Profile } from './pages/Profile';
import { Seasons } from './pages/Seasons';
import { RequestAccess } from './pages/RequestAccess';
import { SetPassword } from './pages/SetPassword';
import { Design, Missing } from './pages/Simple';
import { SiteAdmin } from './pages/SiteAdmin';
import { Vitrine } from './pages/Vitrine';
import { services } from './services';
import { subscribe } from './services/live';
import type { User } from './types';

export function App() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => { services.auth.currentUser().then(setUser); }, []);
  // nom ou rôle modifié ailleurs : le menu suit sans rechargement
  useEffect(() => subscribe(() => { services.auth.currentUser().then((next) => { if (next) setUser(next); }).catch(() => {}); }), []);
  if (user === undefined) return null;

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Vitrine />} />
        <Route path="/commande/:id" element={<PublicOrder />} />
        <Route path="/connexion" element={user ? <Navigate to="/app" replace /> : <Login onUser={setUser} />} />
        <Route path="/mot-de-passe-oublie" element={<ForgotPassword />} />
        <Route path="/demande-acces" element={<RequestAccess />} />
        <Route path="/definir-mot-de-passe" element={<SetPassword />} />
        {/* déconnecté, toute adresse interne ramène à la connexion */}
        {!user && <Route path="/app/*" element={<Navigate to="/connexion" replace />} />}
        <Route path="/app" element={user ? <AppLayout user={user} onUser={setUser} /> : <Navigate to="/connexion" replace />}>
          <Route index element={!user || user.role === 'member' ? <Navigate to="/app/mon-espace" replace /> : <Dashboard role={user.role} />} />
          {user && access(user.role, 'club') !== 'none' && (
            <>
              <Route path="membres" element={<Members role={user.role} />} />
              <Route path="saisons" element={<Seasons role={user.role} />} />
              <Route path="bureau" element={<Board role={user.role} />} />
            </>
          )}
          {user && access(user.role, 'finance') !== 'none' && (
            <>
              <Route path="paiements" element={<Payments role={user.role} />} />
              <Route path="cotisations" element={<Cotisations role={user.role} />} />
              <Route path="depenses" element={<Expenses role={user.role} />} />
              <Route path="bilan" element={<Balance />} />
              <Route path="relances" element={<Reminders role={user.role} />} />
              <Route path="rapports" element={<Reports />} />
              <Route path="analytique" element={<Analytics />} />
            </>
          )}
          {user && access(user.role, 'grades') !== 'none' && <Route path="grades" element={<GradeExam />} />}
          {user && access(user.role, 'club') !== 'none' && <Route path="documents" element={<Documents />} />}
          {user && access(user.role, 'orders') !== 'none' && <Route path="commandes" element={<Orders role={user.role} />} />}
          {user && access(user.role, 'roles') === 'write' && (
            <>
              <Route path="utilisateurs" element={<Users user={user} />} />
              <Route path="parametres" element={<Settings />} />
            </>
          )}
          {user && <Route path="mon-espace" element={<MySpace />} />}
          {user && <Route path="profil" element={<Profile role={user.role} />} />}
          <Route path="site" element={user && access(user.role, 'site') === 'write' ? <SiteAdmin /> : <Navigate to="/app" replace />} />
          <Route path="design" element={<Design />} />
        </Route>
        <Route path="*" element={<Missing />} />
      </Routes>
    </BrowserRouter>
  );
}
