import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import { fetchProfile } from '../lib/data';
import { supabase, type Profile } from '../lib/supabase';

interface AuthState {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  profileError: string | null;
  refreshProfile: (userId: string) => Promise<Profile | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async (userId: string) => {
    try {
      const nextProfile = await fetchProfile(userId);
      setProfile(nextProfile);
      setProfileError(null);
      return nextProfile;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to load your account profile.';
      setProfile(null);
      setProfileError(message);
      throw error;
    }
  }, []);

  useEffect(() => {
    let active = true;
    if (!supabase) {
      setLoading(false);
      return;
    }

    async function initialize() {
      const { data, error } = await supabase!.auth.getSession();
      if (!active) return;
      if (error) setProfileError(error.message);
      setSession(data.session);
      if (data.session?.user.id) {
        try {
          await refreshProfile(data.session.user.id);
        } catch {
          // Profile errors are surfaced in the protected view.
        }
      }
      if (active) setLoading(false);
    }

    void initialize();
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      if (!nextSession) {
        setProfile(null);
        setProfileError(null);
        setLoading(false);
      } else {
        window.setTimeout(() => {
          void refreshProfile(nextSession.user.id).catch(() => undefined);
        }, 0);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [refreshProfile]);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setSession(null);
    setProfile(null);
    setProfileError(null);
  }, []);

  const value = useMemo(
    () => ({ session, profile, loading, profileError, refreshProfile, signOut }),
    [session, profile, loading, profileError, refreshProfile, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider.');
  return context;
}
