import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { supabase } from '../lib/supabaseClient';

export type UserRole = 'user' | 'official' | 'admin';

// Emails from these domains are allowed to be officials.
const OFFICIAL_DOMAINS = ['@kseb.gov.in', '@pwd.gov.in'];

function isOfficialEmail(email?: string | null): boolean {
  if (!email) return false;
  const lower = email.toLowerCase();
  return OFFICIAL_DOMAINS.some((d) => lower.endsWith(d));
}

type AuthUser = {
  id: string;
  email?: string;
  role: UserRole;
};

type AuthContextValue = {
  user: AuthUser | null;
  loading: boolean;
  signIn: (params: {
    email: string;
    password: string;
    role: UserRole;
  }) => Promise<{ error?: string }>;
  signUp: (params: {
    email: string;
    password: string;
    role: UserRole;
  }) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  isOfficial: boolean;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function fetchProfileRole(userId: string): Promise<UserRole> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('role')
      .eq('user_id', userId)
      .maybeSingle();

    if (error || !data?.role) {
      return 'user';
    }
    const role = String(data.role).toLowerCase();
    if (role === 'admin' || role === 'official') return role as UserRole;
    return 'user';
  } catch {
    return 'user';
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadInitialSession() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!isMounted) return;

      if (session?.user) {
        const role = await fetchProfileRole(session.user.id);
        if (isMounted) {
          setUser({
            id: session.user.id,
            email: session.user.email ?? undefined,
            role,
          });
        }
      } else {
        setUser(null);
      }
      if (isMounted) setLoading(false);
    }

    loadInitialSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!isMounted) return;
      if (!session?.user) {
        setUser(null);
        return;
      }
      fetchProfileRole(session.user.id).then((role) => {
        if (!isMounted) return;
        setUser({
          id: session.user.id,
          email: session.user.email ?? undefined,
          role,
        });
      });
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function signIn({
    email,
    password,
    role,
  }: {
    email: string;
    password: string;
    role: UserRole;
  }): Promise<{ error?: string }> {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return { error: error.message };
    }

    if (data.user) {
      // Clamp requested role based on email domain
      const requestedRole = role;
      let finalRole: UserRole =
        requestedRole === 'official' && isOfficialEmail(data.user.email)
          ? 'official'
          : 'user';
      try {
        const existing = await supabase
          .from('profiles')
          .select('id')
          .eq('user_id', data.user.id)
          .maybeSingle();

        if (!existing.error && !existing.data) {
          const { error: insertError } = await supabase
            .from('profiles')
            .insert({
              user_id: data.user.id,
              role: finalRole,
            });
          if (insertError) {
            // ignore, we'll still let them in as user
          }
        } else if (!existing.error && existing.data) {
          finalRole = await fetchProfileRole(data.user.id);
        }
      } catch {
        // profiles table missing or RLS: still let user in with chosen / clamped role
      }
      setUser({
        id: data.user.id,
        email: data.user.email ?? undefined,
        role: finalRole,
      });
    }

    return {};
  }

  async function signUp({
    email,
    password,
    role,
  }: {
    email: string;
    password: string;
    role: UserRole;
  }): Promise<{ error?: string }> {
    const { error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) {
      return { error: error.message };
    }

    // Profile is created on first sign-in (with the role they choose then)
    return {};
  }

  async function signOut() {
    setUser(null);
    await supabase.auth.signOut();
  }

  const isOfficial = Boolean(
    user && (user.role === 'official' || user.role === 'admin')
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        signIn,
        signUp,
        signOut,
        isOfficial,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return ctx;
}
