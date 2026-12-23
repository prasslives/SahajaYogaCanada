import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export type AdminRole = 'coordinator' | 'admin';

export interface AdminMember {
  user_id: string;
  email: string;
  display_name: string;
  role: AdminRole;
  created_at: string;
}

export interface AuthState {
  ready: boolean;
  configured: boolean;
  session: Session | null;
  user: User | null;
  role: AdminRole | null;
  displayName: string;
  isAdmin: boolean;
  isCoordinator: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  refreshRole: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(!isSupabaseConfigured);
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<AdminRole | null>(null);
  const [displayName, setDisplayName] = useState('');

  const loadRole = useCallback(async (user: User | null) => {
    if (!supabase || !user) {
      setRole(null);
      setDisplayName('');
      return;
    }
    const { data, error } = await supabase
      .from('admin_members')
      .select('role, display_name')
      .eq('user_id', user.id)
      .maybeSingle();

    if (error || !data) {
      setRole(null);
      setDisplayName('');
      return;
    }
    setRole(data.role as AdminRole);
    setDisplayName(data.display_name || user.email || '');
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let mounted = true;

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!mounted) return;
        setSession(data.session);
        await loadRole(data.session?.user ?? null);
        if (mounted) setReady(true);
      })
      .catch(() => {
        if (mounted) setReady(true);
      });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      void loadRole(nextSession?.user ?? null);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [loadRole]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return { error: 'Supabase is not configured.' };
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) return { error: error.message };
    await loadRole(data.user ?? null);
    return {};
  }, [loadRole]);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    setRole(null);
    setDisplayName('');
  }, []);

  const refreshRole = useCallback(async () => {
    await loadRole(session?.user ?? null);
  }, [loadRole, session]);

  const value = useMemo<AuthState>(
    () => ({
      ready,
      configured: isSupabaseConfigured,
      session,
      user: session?.user ?? null,
      role,
      displayName,
      isAdmin: role === 'admin' || role === 'coordinator',
      isCoordinator: role === 'coordinator',
      signIn,
      signOut,
      refreshRole,
    }),
    [ready, session, role, displayName, signIn, signOut, refreshRole],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
