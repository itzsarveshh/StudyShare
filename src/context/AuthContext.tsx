import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEMO_PROFILES } from '../data/demoData';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { setDevPreviewDataMode } from '../services/studyShareService';
import type { Profile } from '../types';

export const isDevPreviewAvailable = import.meta.env.DEV;
const DEV_PREVIEW_STORAGE_KEY = 'studyshare_dev_preview_role';

interface AuthContextValue {
  profile: Profile | null;
  loading: boolean;
  isAnonymous: boolean;
  isAdmin: boolean;
  isDevPreview: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ needsEmailConfirm: boolean }>;
  signInAsGuest: (captchaToken?: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  switchDemoRole: (role: 'student' | 'admin' | 'guest') => void;
  enterDevPreview: (role?: 'student' | 'admin' | 'guest') => void;
  exitDevPreview: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function getDemoProfileByRole(role: 'student' | 'admin' | 'guest'): Profile {
  if (role === 'admin') return DEMO_PROFILES[0];
  if (role === 'guest') return DEMO_PROFILES[3];
  return DEMO_PROFILES[1];
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDevPreview, setIsDevPreview] = useState(false);

  const loadSupabaseProfile = useCallback(async (userId: string) => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (!error && data) {
      setProfile(data as Profile);
    } else {
      const { data: userData } = await supabase.auth.getUser();
      const user = userData.user;
      if (user) {
        setProfile({
          id: user.id,
          email: user.email || null,
          full_name: user.is_anonymous
            ? 'Anonymous'
            : (user.user_metadata?.full_name as string) || user.email?.split('@')[0] || 'Student',
          role: 'student',
          is_anonymous: Boolean(user.is_anonymous),
          is_banned: false,
          created_at: user.created_at,
        });
      }
    }
  }, []);

  useEffect(() => {
    // Development-only preview check (statically eliminated in production builds)
    if (import.meta.env.DEV) {
      const params = new URLSearchParams(window.location.search);
      const queryDemo = params.get('demo');
      const savedRole = sessionStorage.getItem(DEV_PREVIEW_STORAGE_KEY) as
        | 'student'
        | 'admin'
        | 'guest'
        | null;

      if (queryDemo === '1' || queryDemo === 'admin' || queryDemo === 'guest' || queryDemo === 'student') {
        const role =
          queryDemo === 'admin' || queryDemo === 'guest' || queryDemo === 'student'
            ? queryDemo
            : 'student';
        sessionStorage.setItem(DEV_PREVIEW_STORAGE_KEY, role);
        setDevPreviewDataMode(true);
        setIsDevPreview(true);
        setProfile(getDemoProfileByRole(role));
        setLoading(false);
        return;
      }

      if (savedRole && (savedRole === 'student' || savedRole === 'admin' || savedRole === 'guest')) {
        setDevPreviewDataMode(true);
        setIsDevPreview(true);
        setProfile(getDemoProfileByRole(savedRole));
        setLoading(false);
        return;
      }
    }

    if (!isSupabaseConfigured || !supabase) {
      setProfile(DEMO_PROFILES[1]);
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!mounted) return;
      if (session?.user) {
        await loadSupabaseProfile(session.user.id);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      if (session?.user) {
        loadSupabaseProfile(session.user.id);
      } else {
        setProfile(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadSupabaseProfile]);

  const enterDevPreview = (role: 'student' | 'admin' | 'guest' = 'student') => {
    if (!import.meta.env.DEV) return;
    sessionStorage.setItem(DEV_PREVIEW_STORAGE_KEY, role);
    setDevPreviewDataMode(true);
    setIsDevPreview(true);
    setProfile(getDemoProfileByRole(role));
  };

  const exitDevPreview = () => {
    if (!import.meta.env.DEV) return;
    sessionStorage.removeItem(DEV_PREVIEW_STORAGE_KEY);
    setDevPreviewDataMode(false);
    setIsDevPreview(false);
    setProfile(null);
  };

  const signIn = async (email: string, password: string) => {
    if (!isSupabaseConfigured || !supabase) {
      const matched = DEMO_PROFILES.find(
        (p) => p.email?.toLowerCase() === email.trim().toLowerCase()
      );
      setProfile(
        matched || {
          ...DEMO_PROFILES[1],
          email: email.trim(),
          full_name: email.split('@')[0] || 'Student',
        }
      );
      return;
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw new Error(error.message);
    if (data.user) {
      await loadSupabaseProfile(data.user.id);
    }
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    if (!isSupabaseConfigured || !supabase) {
      setProfile({
        id: `demo-user-${Date.now()}`,
        email: email.trim(),
        full_name: fullName.trim() || 'Student',
        role: 'student',
        is_anonymous: false,
        is_banned: false,
        created_at: new Date().toISOString(),
      });
      return { needsEmailConfirm: false };
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
        },
        emailRedirectTo: window.location.origin,
      },
    });
    if (error) throw new Error(error.message);
    if (data.user && data.session) {
      await loadSupabaseProfile(data.user.id);
      return { needsEmailConfirm: false };
    }
    return { needsEmailConfirm: true };
  };

  const signInAsGuest = async (captchaToken?: string) => {
    if (!isSupabaseConfigured || !supabase) {
      setProfile(DEMO_PROFILES[3]);
      return;
    }

    const { data, error } = await supabase.auth.signInAnonymously({
      options: captchaToken ? { captchaToken } : undefined,
    });
    if (error) throw new Error(error.message);
    if (data.user) {
      await loadSupabaseProfile(data.user.id);
    }
  };

  const resetPassword = async (email: string) => {
    if (!isSupabaseConfigured || !supabase) {
      return;
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/`,
    });
    if (error) throw new Error(error.message);
  };

  const signOut = async () => {
    if (import.meta.env.DEV && isDevPreview) {
      exitDevPreview();
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setProfile(null);
      return;
    }

    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
    setProfile(null);
  };

  const switchDemoRole = (role: 'student' | 'admin' | 'guest') => {
    if (isSupabaseConfigured && !(import.meta.env.DEV && isDevPreview)) return;
    if (import.meta.env.DEV && isDevPreview) {
      sessionStorage.setItem(DEV_PREVIEW_STORAGE_KEY, role);
    }
    setProfile(getDemoProfileByRole(role));
  };

  return (
    <AuthContext.Provider
      value={{
        profile,
        loading,
        isAnonymous: Boolean(profile?.is_anonymous),
        isAdmin: profile?.role === 'admin' && !profile?.is_banned,
        isDevPreview,
        signIn,
        signUp,
        signInAsGuest,
        resetPassword,
        signOut,
        switchDemoRole,
        enterDevPreview,
        exitDevPreview,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
