import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { access } from './auth/permissions';
import { AppLayout } from './components/AppLayout';
import { Login } from './pages/Login';
import { Members } from './pages/Members';
import { RequestAccess } from './pages/RequestAccess';
import { SetPassword } from './pages/SetPassword';
import { Dashboard, Design, Missing } from './pages/Simple';
import { SiteAdmin } from './pages/SiteAdmin';
import { Vitrine } from './pages/Vitrine';
import { services } from './services';
import type { User } from './types';

export function App() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => { services.auth.currentUser().then(setUser); }, []);
  if (user === undefined) return null;

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Vitrine />} />
        <Route path="/connexion" element={user ? <Navigate to="/app" replace /> : <Login onUser={setUser} />} />
        <Route path="/demande-acces" element={<RequestAccess />} />
        <Route path="/definir-mot-de-passe" element={<SetPassword />} />
        <Route path="/app" element={user ? <AppLayout user={user} onUser={setUser} /> : <Navigate to="/connexion" replace />}>
          <Route index element={<Dashboard />} />
          <Route path="membres" element={user && access(user.role, 'club') !== 'none' ? <Members /> : <Navigate to="/app" replace />} />
          <Route path="site" element={user && access(user.role, 'site') === 'write' ? <SiteAdmin /> : <Navigate to="/app" replace />} />
          <Route path="design" element={<Design />} />
        </Route>
        <Route path="*" element={<Missing />} />
      </Routes>
    </BrowserRouter>
  );
}
