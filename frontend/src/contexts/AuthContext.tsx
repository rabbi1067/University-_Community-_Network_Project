import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { api, readCached } from '../lib/api';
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

function resolveInitialScope(data: MeResponse | null): string {
  if (!data) return 'ALL';
  const isGlobal =
    data?.roles?.includes('SUPER_ADMIN') || data?.roles?.includes('CENTRAL_ADMIN');
  if (!isGlobal && data?.scopedAssociations?.length) return data.scopedAssociations[0].id;
  if (!isGlobal && data?.primaryAssociationId) return data.primaryAssociationId;
  return 'ALL';
}

function normalizeMe(raw: any): MeResponse | null {
  if (!raw) return null;
  const hasProfileCompleteField = typeof raw.profileComplete === 'boolean';
  const incomplete = hasProfileCompleteField
    ? !raw.profileComplete
    : Boolean(raw.profileIncomplete);
  const daysRemaining =
    typeof raw.graceDaysLeft === 'number'
      ? raw.graceDaysLeft
      : typeof raw.profileDaysRemaining === 'number'
      ? raw.profileDaysRemaining
      : 7;
  const locked =
    typeof raw.profileRequired === 'boolean'
      ? raw.profileRequired
      : Boolean(raw.profileGateLocked);
  return {
    ...raw,
    profileIncomplete: incomplete,
    profileDaysRemaining: daysRemaining,
    profileGateLocked: locked,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<MeResponse | null>(() =>
    isDemoActive() ? normalizeMe(readCached<MeResponse>('/me')) : null
  );
  const [loading, setLoading] = useState(false);
  const [associationId, setAssociationId] = useState<string>(() =>
    resolveInitialScope(isDemoActive() ? normalizeMe(readCached<MeResponse>('/me')) : null)
  );

  const refreshMe = useCallback(async () => {
    if (isDemoActive()) {
      const data = normalizeMe(readCached<MeResponse>('/me'));
      setMe(data);
      setAssociationId(resolveInitialScope(data));
      setLoading(false);
      return data;
    }
    setLoading(true);
    try {
      const data = normalizeMe(await api.get<MeResponse>('/me'));
      setMe(data);
      setAssociationId(resolveInitialScope(data));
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
