import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { api } from '../lib/api';
import { isDemoActive, setDemoRoleKey } from '../lib/demo-data.js';
import type { MeResponse } from '../lib/types';

interface AuthContextValue {
  me: MeResponse | null;
  loading: boolean;
  associationId: string;
  setAssociationId: (id: string) => void;
  refreshMe: () => Promise<MeResponse | null>;
  logout: () => Promise<void>;
  hasPermission: (code: string) => boolean;
  hasRole: (code: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [associationId, setAssociationId] = useState<string>('ALL');

  const refreshMe = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<MeResponse>('/me');
      setMe(data);
      const isGlobal =
        data?.roles?.includes('SUPER_ADMIN') || data?.roles?.includes('CENTRAL_ADMIN');
      if (!isGlobal && data?.scopedAssociations?.length) {
        setAssociationId(data.scopedAssociations[0].id);
      } else if (!isGlobal && data?.primaryAssociationId) {
        setAssociationId(data.primaryAssociationId);
      } else {
        setAssociationId('ALL');
      }
      return data;
    } catch {
      setMe(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      if (!isDemoActive()) await api.post('/auth/logout');
    } catch { /* ignore */ }
    setDemoRoleKey(null);
    setMe(null);
    setAssociationId('ALL');
  }, []);

  const hasPermission = useCallback(
    (code: string) => Boolean(me?.permissions?.includes(code)),
    [me]
  );

  const hasRole = useCallback(
    (code: string) => Boolean(me?.roles?.includes(code)),
    [me]
  );

  return (
    <AuthContext.Provider
      value={{ me, loading, associationId, setAssociationId, refreshMe, logout, hasPermission, hasRole }}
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
