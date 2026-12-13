import React, { createContext, useContext, useEffect, useState } from 'react';
import { deleteSecureToken, getSecureToken, mobileApi, saveSecureToken } from '../services/api';

interface MobileAuthContextValue {
  user: any;
  profile: any;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  registerPatient: (payload: Record<string, any>) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const MobileAuthContext = createContext<MobileAuthContextValue | null>(null);

export function MobileAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    try {
      const token = await getSecureToken();
      if (!token) {
        setUser(null);
        setProfile(null);
        return;
      }
      const { data } = await mobileApi.get('/auth/me');
      setUser(data.user);
      setProfile(data.profile || null);
    } catch {
      await deleteSecureToken();
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const login = async (email: string, password: string) => {
    const { data } = await mobileApi.post('/auth/login', { email, password });
    await saveSecureToken(data.token);
    setUser(data.user);
    setProfile(data.profile || null);
  };

  const registerPatient = async (payload: Record<string, any>) => {
    const { data } = await mobileApi.post('/auth/register', { role: 'patient', ...payload });
    await saveSecureToken(data.token);
    setUser(data.user);
    setProfile(data.profile || null);
  };

  const logout = async () => {
    try {
      await mobileApi.post('/auth/logout');
    } catch {
      // Ignore network errors during logout
    }
    await deleteSecureToken();
    setUser(null);
    setProfile(null);
  };

  return (
    <MobileAuthContext.Provider value={{ user, profile, loading, login, registerPatient, logout, refresh }}>
      {children}
    </MobileAuthContext.Provider>
  );
}

export function useMobileAuth() {
  const ctx = useContext(MobileAuthContext);
  if (!ctx) throw new Error('useMobileAuth must be used inside MobileAuthProvider');
  return ctx;
}
