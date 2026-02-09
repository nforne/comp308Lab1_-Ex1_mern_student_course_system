import React, { createContext, useState, useEffect, useContext } from 'react';
import { api } from '../api/fetchClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  async function hydrate() {
    try {
      const res = await api.get('/auth/me');
      setUser(res.user || null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { hydrate(); }, []);

  async function login(payload) {
    await api.post('/auth/login', payload);
    await hydrate();
  }

  async function logout() {
    try { await api.post('/auth/logout'); } catch {}
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
