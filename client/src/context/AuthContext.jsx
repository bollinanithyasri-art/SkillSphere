import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, setUnauthorizedHandler } from '../api/client';

const AuthContext = createContext(null);

const DEFAULT_PLATFORM = {
  project: 'SkillSphere',
  description: 'Online Learning Platform connecting students and instructors with structured courses, lessons, and downloadable resources.',
  message: 'Learn, Grow and Succeed',
  supportEmail: 'support@skillsphere.edu',
  announcement: '',
  allowStudentRegistration: true,
};

function readStoredUser() {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readStoredUser());
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [authMessage, setAuthMessage] = useState('');
  const [platform, setPlatform] = useState(DEFAULT_PLATFORM);

  const logout = useCallback((reason = '') => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    setAuthMessage(reason);
  }, []);

  const login = useCallback((newToken, newUser) => {
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
    setAuthMessage('');
  }, []);

  const refreshPlatform = useCallback(async () => {
    try {
      const data = await apiRequest('/about');
      setPlatform({ ...DEFAULT_PLATFORM, ...data });
    } catch {
      // Keep default platform metadata when backend is unreachable
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler((msg) => {
      logout(msg);
    });
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  useEffect(() => {
    const timer = setTimeout(() => {
      refreshPlatform();
    }, 0);
    return () => clearTimeout(timer);
  }, [refreshPlatform]);

  // Verify stored token against backend on initial mount
  useEffect(() => {
    if (!token) return;
    let active = true;

    apiRequest('/api/profile/me')
      .then((data) => {
        if (!active || !data?.user) return;
        const normalized = {
          id: data.user.mongo_id || data.user.id,
          name: data.user.name,
          email: data.user.email,
          role: data.user.role,
          created_at: data.user.created_at,
        };
        localStorage.setItem('user', JSON.stringify(normalized));
        setUser(normalized);
      })
      .catch(() => {
        // 401 is handled automatically by setUnauthorizedHandler
      });

    return () => {
      active = false;
    };
  }, [token]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        authMessage,
        setAuthMessage,
        login,
        logout,
        platform,
        refreshPlatform,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
