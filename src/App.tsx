import { useEffect, useState } from 'react';
import type { AuthUser, PublicStats, UserRole } from './types';
import { apiRequest, setAuthToken } from './lib/api';
import { LandingPage } from './components/LandingPage';
import { AuthView } from './components/AuthView';
import { DashboardShell } from './components/DashboardShell';

type AppRoute = 'landing' | 'auth' | 'dashboard';

export default function App() {
  const [route, setRoute] = useState<AppRoute>('landing');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authRole, setAuthRole] = useState<UserRole>('student');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [publicStats, setPublicStats] = useState<PublicStats | null>(null);

  useEffect(() => {
    apiRequest<PublicStats>('/api/stats/public')
      .then(setPublicStats)
      .catch(() => {
        // Keep landing page resilient if stats request is transiently unavailable
      });
  }, [route]);

  function handleOpenAuth(mode: 'login' | 'register', role: UserRole = 'student') {
    setAuthMode(mode);
    setAuthRole(role);
    setRoute('auth');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleAuthenticated(authenticatedUser: AuthUser) {
    setUser(authenticatedUser);
    setRoute('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleLogout() {
    setAuthToken(null);
    setUser(null);
    setRoute('landing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (route === 'dashboard' && user) {
    return <DashboardShell user={user} onLogout={handleLogout} />;
  }

  if (route === 'auth') {
    return (
      <AuthView
        initialMode={authMode}
        initialRole={authRole}
        onBackHome={() => setRoute('landing')}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  return <LandingPage stats={publicStats} onOpenAuth={handleOpenAuth} />;
}
