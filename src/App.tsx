import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { access } from './auth/permissions';
import { AppLayout } from './components/AppLayout';
import { Members } from './pages/Members';
import { Dashboard, Design, Missing } from './pages/Simple';
import { services } from './services';
import type { User } from './types';

export function App() {
  const [user, setUser] = useState<User | null>(null);
  useEffect(() => { services.auth.currentUser().then(setUser); }, []);
  if (!user) return null;

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/app" replace />} />
        <Route path="/app" element={<AppLayout user={user} onUser={setUser} />}>
          <Route index element={<Dashboard />} />
          <Route path="membres" element={access(user.role, 'club') === 'none' ? <Navigate to="/app" replace /> : <Members />} />
          <Route path="design" element={<Design />} />
        </Route>
        <Route path="*" element={<Missing />} />
      </Routes>
    </BrowserRouter>
  );
}
