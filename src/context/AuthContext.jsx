import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { authApi } from '../api/authApi';
import { registerUnauthorizedHandler, setAccessToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isInitializing, setIsInitializing] = useState(true);

  const handleForcedLogout = useCallback(() => {
    setAccessToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(handleForcedLogout);
  }, [handleForcedLogout]);

  // On app load, attempt silent token refresh via httpOnly cookie (or mock session hint)
  useEffect(() => {
    let active = true;
    async function initAuth() {
      try {
        const res = await authApi.refresh();
        if (!active) return;
        if (res?.user) {
          setUser(res.user);
        } else if (res?.accessToken) {
          const meRes = await authApi.me();
          if (active && meRes?.user) setUser(meRes.user);
        }
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setIsInitializing(false);
      }
    }
    initAuth();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const data = await authApi.login(credentials);
    setUser(data.user);
    toast.success(`Welcome back, ${data.user.name}`);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await authApi.register(payload);
    setUser(data.user);
    toast.success('Account created! Welcome to FootpathScore.');
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      toast.success('Signed out');
    }
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const data = await authApi.updateProfile(payload);
    setUser(data.user);
    toast.success('Profile updated');
    return data.user;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isInitializing,
        login,
        register,
        logout,
        updateProfile,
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
