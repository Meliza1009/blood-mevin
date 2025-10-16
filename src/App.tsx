import { useState, useEffect } from 'react';
import { LandingPage } from './components/LandingPage';
import { DonorDashboard } from './components/DonorDashboardNew';
import { HospitalDashboard } from './components/HospitalDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthModal } from './components/AuthModal';
import bloodBridgeApi from './services/bloodBridgeApi';
import { UserRole } from './types';

export interface AppUser {
  id: string;
  email: string;
  role: UserRole;
  access_token?: string;
  profile?: any;
}

export default function App() {
  const [user, setUser] = useState<AppUser | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authRole, setAuthRole] = useState<UserRole>('donor');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for existing session
    checkSession();
  }, []);

  const checkSession = async () => {
    try {
      setLoading(true);
      const { session, user: sessionUser } = await bloodBridgeApi.auth.getSession();
      
      if (session && sessionUser) {
        const role = sessionUser.user_metadata?.role as UserRole;
        
        // Get user profile based on role
        let profile = null;
        if (role === 'donor') {
          const result = await bloodBridgeApi.donor.getProfile(sessionUser.id);
          if (result.success) profile = result.data;
        } else if (role === 'hospital') {
          const result = await bloodBridgeApi.hospital.getProfile(sessionUser.id);
          if (result.success) profile = result.data;
        }

        setUser({
          id: sessionUser.id,
          email: sessionUser.email || '',
          role: role || 'donor',
          access_token: session.access_token,
          profile
        });
      }
    } catch (error) {
      console.error('Session check error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAuth = (role: UserRole, mode: 'login' | 'signup') => {
    setAuthRole(role);
    setAuthMode(mode);
    setShowAuthModal(true);
  };

  const handleAuthSuccess = (userData: AppUser) => {
    setUser(userData);
    setShowAuthModal(false);
  };

  const handleLogout = async () => {
    const result = await bloodBridgeApi.auth.logout();
    if (result.success) {
      setUser(null);
    }
  };

  // Show loading spinner while checking session
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading Blood Bridge...</p>
        </div>
      </div>
    );
  }

  // Render appropriate dashboard based on user role
  if (user) {
    switch (user.role) {
      case 'donor':
        return <DonorDashboard user={user} onLogout={handleLogout} />;
      case 'hospital':
        return <HospitalDashboard user={user} onLogout={handleLogout} />;
      case 'admin':
        return <AdminDashboard user={user} onLogout={handleLogout} />;
      default:
        return <LandingPage onAuth={handleAuth} />;
    }
  }

  return (
    <>
      <LandingPage onAuth={handleAuth} />
      {showAuthModal && (
        <AuthModal
          role={authRole}
          mode={authMode}
          onClose={() => setShowAuthModal(false)}
          onSuccess={handleAuthSuccess}
        />
      )}
    </>
  );
}
