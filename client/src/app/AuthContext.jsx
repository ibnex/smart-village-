import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import i18n from '../i18n';
import { api, setAccessToken } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [accessToken, setTokenState] = useState(null);
  const [isInitializing, setIsInitializing] = useState(true);

  const applySession = useCallback((session) => {
    const token = session?.accessToken || null;
    const nextUser = session?.user || null;
    setAccessToken(token);
    setTokenState(token);
    setUser(nextUser);
    if (nextUser?.preferredLanguage) {
      i18n.changeLanguage(nextUser.preferredLanguage);
    }
  }, []);

  // Silent session restore using HttpOnly refresh cookie
  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        const res = await api.post('/auth/refresh');
        if (active && res.data?.data?.user) {
          applySession(res.data.data);
        }
      } catch {
        if (active) {
          setAccessToken(null);
          setTokenState(null);
          setUser(null);
        }
      } finally {
        if (active) setIsInitializing(false);
      }
    }
    restore();
    return () => {
      active = false;
    };
  }, [applySession]);

  const registerCitizen = useCallback(
    async (payload) => {
      const res = await api.post('/auth/register/citizen', payload);
      applySession(res.data.data);
      return res.data.data.user;
    },
    [applySession]
  );

  const registerOfficer = useCallback(
    async (payload) => {
      const res = await api.post('/auth/register/officer', payload);
      applySession(res.data.data);
      return res.data.data.user;
    },
    [applySession]
  );

  const reapplyOfficer = useCallback(async (requestedVillageCode) => {
    const res = await api.post('/auth/officer/reapply', { requestedVillageCode });
    setUser(res.data.data.user);
    return res.data.data.user;
  }, []);

  const login = useCallback(
    async ({ phone, password, expectedRole }) => {
      const res = await api.post('/auth/login', { phone, password, expectedRole });
      applySession(res.data.data);
      return res.data.data.user;
    },
    [applySession]
  );

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Clear local session regardless of network state
    } finally {
      setAccessToken(null);
      setTokenState(null);
      setUser(null);
      queryClient.clear();
    }
  }, [queryClient]);

  const changeLanguage = useCallback(
    async (langCode) => {
      i18n.changeLanguage(langCode);
      if (user) {
        setUser((prev) => (prev ? { ...prev, preferredLanguage: langCode } : prev));
        try {
          await api.patch('/auth/me/language', { preferredLanguage: langCode });
        } catch {
          // Non-fatal: language already updated locally
        }
      }
    },
    [user]
  );

  const value = useMemo(
    () => ({
      user,
      accessToken,
      isInitializing,
      registerCitizen,
      registerOfficer,
      reapplyOfficer,
      login,
      logout,
      changeLanguage
    }),
    [user, accessToken, isInitializing, registerCitizen, registerOfficer, reapplyOfficer, login, logout, changeLanguage]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
