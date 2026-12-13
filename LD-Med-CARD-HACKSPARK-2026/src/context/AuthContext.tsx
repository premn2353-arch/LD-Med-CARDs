import React, { createContext, useContext, useState, useCallback } from 'react';
import { api, setAuthToken } from '../services/api';

export type UserRole = 'patient' | 'doctor' | 'hospital' | 'admin';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  phone?: string;
  status: string;
  verificationStatus: string;
  createdAt: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  profile: Record<string, any> | null;
  unreadNotifications: number;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (payload: Record<string, any>) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<Record<string, any> | null>(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const refreshSession = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setProfile(data.profile || null);
      setUnreadNotifications(data.unreadNotifications || 0);
    } catch {
      setAuthToken(null);
      setUser(null);
      setProfile(null);
      setUnreadNotifications(0);
    }
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<AuthUser> => {
    const { data } = await api.post('/auth/login', { email, password });
    setAuthToken(data.token);
    setUser(data.user);
    setProfile(data.profile || null);
    try {
      const notifRes = await api.get('/notifications');
      setUnreadNotifications(notifRes.data.unreadCount || 0);
    } catch {
      setUnreadNotifications(0);
    }
    return data.user;
  }, []);

  const register = useCallback(async (payload: Record<string, any>): Promise<AuthUser> => {
    const { data } = await api.post('/auth/register', payload);
    setAuthToken(data.token);
    setUser(data.user);
    setProfile(data.profile || null);
    setUnreadNotifications(1);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Clear local session even if server already expired token
    } finally {
      setAuthToken(null);
      setUser(null);
      setProfile(null);
      setUnreadNotifications(0);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        unreadNotifications,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
