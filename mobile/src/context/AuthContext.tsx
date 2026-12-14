import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, setToken } from '../lib/api';
import { connectSocket, disconnectSocket } from '../lib/socket';
import { User } from '../lib/types';

type Ctx = {
  user: User | null; booting: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (d: { name: string; email: string; password: string; phone?: string }) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (u: User) => void;
};
const AuthCtx = createContext<Ctx>(null as any);
const KEY = 'tx.token';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [booting, setBooting] = useState(true);

  const start = useCallback((token: string, u: User) => {
    setToken(token);
    connectSocket(token);
    setUser(u);
  }, []);

  useEffect(() => {
    (async () => {
      const t = await AsyncStorage.getItem(KEY);
      if (t) {
        setToken(t);
        try { const { user: u } = await api('/auth/me'); start(t, u); } catch { await AsyncStorage.removeItem(KEY); setToken(null); }
      }
      setBooting(false);
    })();
  }, [start]);

  const finish = async (r: { token: string; user: User }) => { await AsyncStorage.setItem(KEY, r.token); start(r.token, r.user); };

  const value: Ctx = {
    user, booting, setUser,
    login: async (email, password) => finish(await api('/auth/login', { body: { email, password } })),
    register: async (d) => finish(await api('/auth/register', { body: d })),
    logout: async () => { await AsyncStorage.removeItem(KEY); setToken(null); disconnectSocket(); setUser(null); },
  };
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
export const useAuth = () => useContext(AuthCtx);
