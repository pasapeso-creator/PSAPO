import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '../src/supabase';
import { AppUser } from '../types';
import { INITIAL_CREDITS } from '../constants';

// Diagnostic Helper
const EnvCheck = () => {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  return {
    hasUrl: !!url && url.length > 0,
    hasKey: !!key && key.length > 0,
    urlValue: url ? `${url.substring(0, 15)}...` : '(missing)',
  };
};

interface AuthContextType {
  user: User | null;
  appUser: AppUser | null;
  loading: boolean;
  isAuthenticating: boolean;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshUserData: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [appUser, setAppUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Helper to map Supabase profile to AppUser
  const mapProfileToAppUser = (user: User, profile: any): AppUser => {
    return {
      uid: user.id,
      email: user.email || '',
      displayName: profile?.display_name || user.user_metadata?.full_name || 'User',
      photoURL: profile?.photo_url || user.user_metadata?.avatar_url || '',
      createdAt: new Date(profile?.created_at || user.created_at),
      accountType: profile?.account_type || 'free',
      subscriptionExpiresAt: profile?.subscription_expires_at ? new Date(profile.subscription_expires_at) : null,
      credits: profile?.credits ?? INITIAL_CREDITS,
      totalCreditsUsed: profile?.total_credits_used || 0,
      isAdmin: profile?.is_admin || false,
    };
  };

  const fetchProfile = useCallback(async (currentUser: User) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', currentUser.id)
        .single();

      if (error) {
        console.error('Error fetching profile:', error);
        // Fallback if profile missing
        const fallbackUser: AppUser = {
            uid: currentUser.id,
            email: currentUser.email || '',
            displayName: currentUser.user_metadata?.full_name || '',
            photoURL: currentUser.user_metadata?.avatar_url || '',
            createdAt: new Date(currentUser.created_at),
            accountType: 'free',
            subscriptionExpiresAt: null,
            credits: INITIAL_CREDITS,
            totalCreditsUsed: 0,
            isAdmin: false
        };
        setAppUser(fallbackUser);
        return;
      }

      if (data) {
        setAppUser(mapProfileToAppUser(currentUser, data));
      }
    } catch (err: any) {
      console.error('Unexpected error fetching profile:', err);
      // Don't block app on profile fetch error, just log it
    }
  }, []);

  useEffect(() => {
    console.log('[Auth] Initializing...');
    let mounted = true;

    // Timeout safety net
    const timeoutId = setTimeout(() => {
      if (mounted && loading) {
        console.error('[Auth] Timeout reached! Forcing loading to false.');
        setError('Connection timed out (15s). Please check if your Supabase project is PAUSED in the dashboard.');
        setLoading(false);
      }
    }, 15000); // 15 seconds timeout for cold starts

    // 1. Get initial session
    supabase.auth.getSession().then(({ data: { session }, error: sessionError }) => {
      if (!mounted) return;
      
      if (sessionError) {
        console.error('[Auth] getSession Error:', sessionError);
        setError(`Auth Error: ${sessionError.message}`);
        setLoading(false);
        return;
      }

      console.log('[Auth] getSession success:', session?.user?.email ?? 'No session');
      setUser(session?.user ?? null);
      
      if (session?.user) {
        fetchProfile(session.user).finally(() => {
            if (mounted) {
                console.log('[Auth] fetchProfile complete');
                setLoading(false);
            }
        });
      } else {
         setLoading(false);
      }
    }).catch(err => {
        if (mounted) {
            console.error('[Auth] Critical init error:', err);
            setError(`Critical Error: ${err.message || 'Unknown error'}`);
            setLoading(false);
        }
    });

    // 2. Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!mounted) return;
      console.log(`[Auth] Event: ${_event}`, session?.user?.email);
      
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      
      if (currentUser) {
        await fetchProfile(currentUser);
      } else {
        setAppUser(null);
      }
      
      setLoading(false);
      setIsAuthenticating(false);
    });

    return () => {
      mounted = false;
      clearTimeout(timeoutId);
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

  const refreshUserData = async () => {
    if (user) {
      await fetchProfile(user);
    }
  };

  const signInWithGoogle = async () => {
    setIsAuthenticating(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin
        }
      });
      if (error) throw error;
    } catch (error) {
      console.error('Error signing in with Google:', error);
      setIsAuthenticating(false);
      throw error;
    }
  };

  const logout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setAppUser(null);
      setUser(null);
    } catch (error) {
      console.error('Error signing out:', error);
      throw error;
    }
  };

  // ==========================================
  // DIAGNOSTIC ERROR SCREEN
  // ==========================================
  // If we have a critical error or if env vars are missing, show this.
  const envStatus = EnvCheck();
  
  if (error || !envStatus.hasUrl || !envStatus.hasKey) {
    return (
      <div style={{
        minHeight: '100vh',
        backgroundColor: '#0f172a',
        color: 'white',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        textAlign: 'center',
        direction: 'ltr'
      }}>
        <h1 style={{ color: '#ef4444', fontSize: '24px', marginBottom: '16px' }}>
          System Diagnosis: Application Failed to Load
        </h1>
        
        <div style={{ backgroundColor: '#1e293b', padding: '20px', borderRadius: '8px', maxWidth: '600px', width: '100%' }}>
          <h3 style={{ borderBottom: '1px solid #334155', paddingBottom: '10px', marginBottom: '10px' }}>
            Root Cause Analysis
          </h3>
          
          <div style={{ marginBottom: '15px', textAlign: 'left' }}>
            <p><strong>Status:</strong> {error ? 'Runtime Error' : 'Configuration Error'}</p>
            {error && <p style={{ color: '#fca5a5' }}><strong>Error Message:</strong> {error}</p>}
          </div>

          <h3 style={{ borderBottom: '1px solid #334155', paddingBottom: '10px', marginBottom: '10px', marginTop: '20px' }}>
            Environment Check (Vercel)
          </h3>
          
          <ul style={{ textAlign: 'left', listStyle: 'none', padding: 0 }}>
            <li style={{ marginBottom: '8px', display: 'flex', alignItems: 'center' }}>
              <span style={{ marginRight: '10px' }}>{envStatus.hasUrl ? '✅' : '❌'}</span>
              <span><strong>VITE_SUPABASE_URL:</strong> {envStatus.hasUrl ? 'Connected' : 'MISSING'}</span>
            </li>
            <li style={{ marginBottom: '8px', display: 'flex', alignItems: 'center' }}>
              <span style={{ marginRight: '10px' }}>{envStatus.hasKey ? '✅' : '❌'}</span>
              <span><strong>VITE_SUPABASE_ANON_KEY:</strong> {envStatus.hasKey ? 'Present' : 'MISSING'}</span>
            </li>
          </ul>

          <div style={{ marginTop: '20px', padding: '10px', backgroundColor: '#334155', borderRadius: '4px', fontSize: '14px' }}>
            <strong>Action Required:</strong>
            <ul style={{ textAlign: 'left', marginTop: '5px' }}>
              <li>If "MISSING": Add Environment Variables in Vercel Settings.</li>
              <li>Then trigger a <strong>Redeploy</strong> (Environment variables are fixed at build time).</li>
              <li>If "Runtime Error": Check Supabase "Authentication" settings and "Redirect URLs".</li>
            </ul>
          </div>
          
          <button 
            onClick={() => window.location.reload()}
            style={{ marginTop: '20px', padding: '10px 20px', backgroundColor: '#3b82f6', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  const value: AuthContextType = {
    user,
    appUser,
    loading,
    isAuthenticating,
    isAdmin: appUser?.isAdmin || false,
    signInWithGoogle,
    logout,
    refreshUserData,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
