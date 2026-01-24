import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '../src/supabase';
import { AppUser } from '../types';
import { INITIAL_CREDITS } from '../constants';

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
        // If profile doesn't exist yet (race condition with trigger), fallback to minimal data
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
    } catch (err) {
      console.error('Unexpected error fetching profile:', err);
    }
  }, []);

  useEffect(() => {
    console.log('[Auth] Initializing...');
    
    // 1. Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      console.log('[Auth] getSession result:', session?.user?.email ?? 'No session');
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user).finally(() => {
            // Ensure loading is set to false even if fetchProfile succeeds here
            // Note: onAuthStateChange usually handles this too, but for safety:
            console.log('[Auth] fetchProfile complete (initial session)');
        });
      } else {
         // No user, stop loading immediately
         setLoading(false);
      }
    }).catch(err => {
        console.error('[Auth] getSession error:', err);
        setLoading(false);
    });

    // 2. Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      console.log(`[Auth] Event: ${_event}`, session?.user?.email);
      
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      
      if (currentUser) {
        await fetchProfile(currentUser);
      } else {
        setAppUser(null);
      }
      
      console.log('[Auth] Setting loading false');
      setLoading(false);
      setIsAuthenticating(false);
    });

    return () => subscription.unsubscribe();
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
