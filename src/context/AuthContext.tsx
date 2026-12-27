import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { DEMO_ADMIN_PROFILE, DEMO_SELLER_PROFILE } from '../data/seedBusinesses';
import { isValidLumsEmail } from '../lib/slug';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { SellerProfile } from '../types/marketplace';

const DEMO_AUTH_STORAGE_KEY = 'lums_marketplace_demo_user_v1';

interface AuthContextValue {
  user: SellerProfile | null;
  loading: boolean;
  isDemoMode: boolean;
  signInDemoSeller: (customEmail?: string, fullName?: string) => SellerProfile;
  signInDemoAdmin: () => SellerProfile;
  sendEmailOtp: (email: string, fullName?: string) => Promise<{ message: string }>;
  verifyEmailOtp: (email: string, token: string) => Promise<void>;
  signInWithPassword: (email: string, password: string) => Promise<void>;
  signUpWithPassword: (
    email: string,
    password: string,
    fullName: string,
  ) => Promise<{ needsVerification: boolean }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SellerProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadSupabaseProfile = useCallback(async (userId: string, fallbackEmail?: string) => {
    if (!supabase) return null;
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (data) {
      return data as SellerProfile;
    }

    if (fallbackEmail && isValidLumsEmail(fallbackEmail)) {
      return {
        id: userId,
        full_name: fallbackEmail.split('@')[0],
        lums_email: fallbackEmail,
        is_verified: true,
        role: 'seller',
        created_at: new Date().toISOString(),
      } satisfies SellerProfile;
    }
    return null;
  }, []);

  useEffect(() => {
    let active = true;

    if (!isSupabaseConfigured || !supabase) {
      try {
        const stored = localStorage.getItem(DEMO_AUTH_STORAGE_KEY);
        if (stored) {
          setUser(JSON.parse(stored) as SellerProfile);
        }
      } catch {
        localStorage.removeItem(DEMO_AUTH_STORAGE_KEY);
      } finally {
        setLoading(false);
      }
      return;
    }

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!active) return;
        const sessionUser = data.session?.user;
        if (sessionUser) {
          const profile = await loadSupabaseProfile(sessionUser.id, sessionUser.email);
          if (active) setUser(profile);
        } else {
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!active) return;
      if (session?.user) {
        const profile = await loadSupabaseProfile(session.user.id, session.user.email);
        if (active) setUser(profile);
      } else {
        setUser(null);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [loadSupabaseProfile]);

  const signInDemoSeller = useCallback((customEmail?: string, fullName?: string) => {
    const email = (customEmail?.trim() || DEMO_SELLER_PROFILE.lums_email).toLowerCase();
    if (!isValidLumsEmail(email)) {
      throw new Error('Seller accounts require a verified @lums.edu.pk email.');
    }

    const profile: SellerProfile =
      email === DEMO_SELLER_PROFILE.lums_email
        ? DEMO_SELLER_PROFILE
        : email === DEMO_ADMIN_PROFILE.lums_email
          ? DEMO_ADMIN_PROFILE
          : {
              id: `demo-seller-${email.replace(/[^a-z0-9]/g, '')}`,
              full_name: fullName?.trim() || email.split('@')[0],
              lums_email: email,
              is_verified: true,
              role: 'seller',
              created_at: new Date().toISOString(),
            };

    localStorage.setItem(DEMO_AUTH_STORAGE_KEY, JSON.stringify(profile));
    setUser(profile);
    return profile;
  }, []);

  const signInDemoAdmin = useCallback(() => {
    localStorage.setItem(DEMO_AUTH_STORAGE_KEY, JSON.stringify(DEMO_ADMIN_PROFILE));
    setUser(DEMO_ADMIN_PROFILE);
    return DEMO_ADMIN_PROFILE;
  }, []);

  const sendEmailOtp = useCallback(
    async (email: string, fullName?: string) => {
      const normalized = email.trim().toLowerCase();
      if (!isValidLumsEmail(normalized)) {
        throw new Error('Seller accounts require a verified @lums.edu.pk email.');
      }

      if (!supabase) {
        signInDemoSeller(normalized, fullName);
        return {
          message: `Signed in via Demo Mode as ${normalized}`,
        };
      }

      const { error } = await supabase.auth.signInWithOtp({
        email: normalized,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: `${window.location.origin}/dashboard`,
          data: fullName?.trim() ? { full_name: fullName.trim() } : undefined,
        },
      });

      if (error) throw new Error(error.message);
      return {
        message: `We sent a 6-digit login code to ${normalized}. Check your LUMS Outlook inbox (and Junk folder).`,
      };
    },
    [signInDemoSeller],
  );

  const verifyEmailOtp = useCallback(
    async (email: string, token: string) => {
      const normalized = email.trim().toLowerCase();
      const cleanedToken = token.replace(/\s+/g, '');
      if (!isValidLumsEmail(normalized)) {
        throw new Error('Seller accounts require a verified @lums.edu.pk email.');
      }
      if (!/^\d{6,8}$/.test(cleanedToken)) {
        throw new Error('Enter the 6-digit verification code from your LUMS email.');
      }

      if (!supabase) {
        signInDemoSeller(normalized);
        return;
      }

      const { data, error } = await supabase.auth.verifyOtp({
        email: normalized,
        token: cleanedToken,
        type: 'email',
      });

      if (error) throw new Error(error.message);
      if (data.user) {
        const profile = await loadSupabaseProfile(data.user.id, data.user.email);
        setUser(profile);
      }
    },
    [loadSupabaseProfile, signInDemoSeller],
  );

  const signInWithPassword = useCallback(
    async (email: string, password: string) => {
      const normalized = email.trim().toLowerCase();
      if (!isValidLumsEmail(normalized)) {
        throw new Error('Seller accounts require a verified @lums.edu.pk email.');
      }

      if (!supabase) {
        signInDemoSeller(normalized);
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: normalized,
        password,
      });
      if (error) throw new Error(error.message);
    },
    [signInDemoSeller],
  );

  const signUpWithPassword = useCallback(
    async (email: string, password: string, fullName: string) => {
      const normalized = email.trim().toLowerCase();
      if (!isValidLumsEmail(normalized)) {
        throw new Error('Seller accounts require a verified @lums.edu.pk email.');
      }

      if (!supabase) {
        signInDemoSeller(normalized, fullName);
        return { needsVerification: false };
      }

      const { data, error } = await supabase.auth.signUp({
        email: normalized,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/dashboard`,
          data: { full_name: fullName.trim() || normalized.split('@')[0] },
        },
      });

      if (error) throw new Error(error.message);
      return { needsVerification: !data.session };
    },
    [signInDemoSeller],
  );

  const signOut = useCallback(async () => {
    if (!supabase) {
      localStorage.removeItem(DEMO_AUTH_STORAGE_KEY);
      setUser(null);
      return;
    }
    await supabase.auth.signOut();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isDemoMode: !isSupabaseConfigured,
      signInDemoSeller,
      signInDemoAdmin,
      sendEmailOtp,
      verifyEmailOtp,
      signInWithPassword,
      signUpWithPassword,
      signOut,
    }),
    [
      user,
      loading,
      signInDemoSeller,
      signInDemoAdmin,
      sendEmailOtp,
      verifyEmailOtp,
      signInWithPassword,
      signUpWithPassword,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
