'use client';
import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const stored = sessionStorage.getItem('disastersos_token');
    const storedUser = sessionStorage.getItem('disastersos_user');
    if (stored) {
      setToken(stored);
      try { setUser(JSON.parse(storedUser)); } catch { /* ignore */ }
    }
    setLoading(false);
  }, []);

  const login = useCallback((tokenValue, userData) => {
    setToken(tokenValue);
    setUser(userData);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('disastersos_token', tokenValue);
      sessionStorage.setItem('disastersos_user', JSON.stringify(userData));
    }
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('disastersos_token');
      sessionStorage.removeItem('disastersos_user');
      sessionStorage.removeItem('disastersos_admin_token');
    }
  }, []);

  const isAdmin = user?.role && ['super_admin', 'state_admin', 'district_officer'].includes(user.role);
  const isResponder = isAdmin || user?.role === 'responder';
  const isCoordinator = isResponder || user?.role === 'ngo';

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, isAdmin, isResponder, isCoordinator }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
