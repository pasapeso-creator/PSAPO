import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { 
  User, 
  onAuthStateChanged, 
  signInWithPopup, 
  signInWithRedirect, 
  signOut, 
  getRedirectResult, 
  setPersistence, 
  browserLocalPersistence 
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp, onSnapshot } from 'firebase/firestore';
import { auth, db, googleProvider } from '../firebase';
import { AppUser } from '../types';
import { INITIAL_CREDITS } from '../constants';

interface AuthContextType {
  user: User | null;
  appUser: AppUser | null;
  loading: boolean;
  isAuthenticating: boolean; // NEW: Tracks if auth is in progress (especially redirect)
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

// ============================================
// MOBILE DETECTION HELPER
// ============================================
const isMobileDevice = (): boolean => {
  if (typeof window === 'undefined') return false;
  
  const userAgent = navigator.userAgent || navigator.vendor || (window as any).opera;
  const mobileRegex = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini|mobile|tablet/i;
  const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const isSmallScreen = window.innerWidth <= 768;
  
  return mobileRegex.test(userAgent.toLowerCase()) || (isTouchDevice && isSmallScreen);
};

// ============================================
// SESSION STORAGE KEY for tracking redirect
// ============================================
const REDIRECT_IN_PROGRESS_KEY = 'firebase_redirect_in_progress';

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [appUser, setAppUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [redirectChecked, setRedirectChecked] = useState(false);

  // ============================================
  // ENSURE USER DOCUMENT EXISTS IN FIRESTORE
  // ============================================
  const ensureUserDocument = useCallback(async (firebaseUser: User): Promise<void> => {
    const userRef = doc(db, 'users', firebaseUser.uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      const newUser: Omit<AppUser, 'uid'> = {
        email: firebaseUser.email || '',
        displayName: firebaseUser.displayName || 'مستخدم',
        photoURL: firebaseUser.photoURL || '',
        createdAt: new Date(),
        accountType: 'free',
        subscriptionExpiresAt: null,
        credits: INITIAL_CREDITS,
        totalCreditsUsed: 0,
        isAdmin: false,
      };

      await setDoc(userRef, {
        ...newUser,
        createdAt: serverTimestamp(),
      });
    }
  }, []);

  // ============================================
  // CONVERT FIRESTORE DATA TO APPUSER
  // ============================================
  const mapDocToAppUser = useCallback((firebaseUser: User, data: any): AppUser => {
    return {
      uid: firebaseUser.uid,
      email: data.email,
      displayName: data.displayName,
      photoURL: data.photoURL,
      createdAt: data.createdAt?.toDate() || new Date(),
      accountType: data.accountType || 'free',
      subscriptionExpiresAt: data.subscriptionExpiresAt?.toDate() || null,
      credits: data.credits ?? INITIAL_CREDITS,
      totalCreditsUsed: data.totalCreditsUsed || 0,
      isAdmin: data.isAdmin || false,
    };
  }, []);

  // ============================================
  // REFRESH USER DATA
  // ============================================
  const refreshUserData = useCallback(async () => {
    if (user) {
      await ensureUserDocument(user);
    }
  }, [user, ensureUserDocument]);

  // ============================================
  // STEP 1: HANDLE REDIRECT RESULT (CRITICAL FOR MOBILE)
  // This MUST run BEFORE we trust onAuthStateChanged
  // ============================================
  useEffect(() => {
    const handleRedirectResult = async () => {
      try {
        // Check if we're expecting a redirect result
        const wasRedirecting = sessionStorage.getItem(REDIRECT_IN_PROGRESS_KEY);
        
        if (wasRedirecting) {
          console.log('[Auth] Checking for redirect result...');
          setIsAuthenticating(true);
        }

        // Force local persistence FIRST
        await setPersistence(auth, browserLocalPersistence);
        
        // Check for redirect result
        const result = await getRedirectResult(auth);
        
        if (result) {
          console.log('[Auth] ✅ Redirect login successful:', result.user.email);
          // Clear the redirect flag
          sessionStorage.removeItem(REDIRECT_IN_PROGRESS_KEY);
        } else if (wasRedirecting) {
          console.log('[Auth] ⚠️ No redirect result found, but was expecting one');
        }
      } catch (error: any) {
        console.error('[Auth] ❌ Redirect result error:', error);
        
        // Handle specific errors
        if (error.code === 'auth/missing-or-invalid-nonce') {
          console.log('[Auth] Nonce error - user may need to sign in again');
        }
      } finally {
        // Clear the redirect flag
        sessionStorage.removeItem(REDIRECT_IN_PROGRESS_KEY);
        setIsAuthenticating(false);
        setRedirectChecked(true);
      }
    };

    handleRedirectResult();
  }, []);

  // ============================================
  // STEP 2: LISTEN TO AUTH STATE (Only after redirect check)
  // ============================================
  useEffect(() => {
    // Don't start listening until redirect check is complete
    if (!redirectChecked) return;

    let unsubscribeFirestore: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      console.log('[Auth] Auth state changed:', firebaseUser?.email || 'null');
      setUser(firebaseUser);
      
      // Cleanup previous Firestore listener
      if (unsubscribeFirestore) {
        unsubscribeFirestore();
        unsubscribeFirestore = null;
      }

      if (firebaseUser) {
        try {
          await ensureUserDocument(firebaseUser);
          
          const userRef = doc(db, 'users', firebaseUser.uid);
          unsubscribeFirestore = onSnapshot(userRef, (docSnap) => {
            if (docSnap.exists()) {
              const userData = mapDocToAppUser(firebaseUser, docSnap.data());
              setAppUser(userData);
              console.log('[Auth] ✅ User data loaded:', userData.email);
            } else {
              setAppUser(null);
            }
          }, (error) => {
            console.error('[Auth] Firestore listener error:', error);
            setAppUser(null);
          });
          
        } catch (error) {
          console.error('[Auth] Error handling user:', error);
          setAppUser(null);
        }
      } else {
        setAppUser(null);
      }
      
      setLoading(false);
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeFirestore) unsubscribeFirestore();
    };
  }, [redirectChecked, ensureUserDocument, mapDocToAppUser]);

  // ============================================
  // SIGN IN WITH GOOGLE (Hybrid: Popup for Desktop, Redirect for Mobile)
  // ============================================
  const signInWithGoogle = useCallback(async () => {
    try {
      setIsAuthenticating(true);
      
      // ALWAYS set persistence first
      await setPersistence(auth, browserLocalPersistence);
      
      const isMobile = isMobileDevice();
      console.log('[Auth] Sign in attempt. Mobile:', isMobile);
      
      if (isMobile) {
        // MOBILE: Use redirect (more reliable on mobile browsers)
        console.log('[Auth] Using signInWithRedirect for mobile');
        
        // Set flag BEFORE redirect so we know to check result on return
        sessionStorage.setItem(REDIRECT_IN_PROGRESS_KEY, 'true');
        
        // This will redirect away from the page
        await signInWithRedirect(auth, googleProvider);
        // Code below won't execute - page redirects
        
      } else {
        // DESKTOP: Use popup (faster, better UX)
        console.log('[Auth] Using signInWithPopup for desktop');
        
        try {
          await signInWithPopup(auth, googleProvider);
          console.log('[Auth] ✅ Popup sign-in successful');
        } catch (popupError: any) {
          // If popup fails, fallback to redirect
          if (popupError.code === 'auth/popup-blocked' || 
              popupError.code === 'auth/popup-closed-by-user' ||
              popupError.code === 'auth/cancelled-popup-request') {
            console.log('[Auth] Popup failed, falling back to redirect');
            sessionStorage.setItem(REDIRECT_IN_PROGRESS_KEY, 'true');
            await signInWithRedirect(auth, googleProvider);
          } else {
            throw popupError;
          }
        }
      }
    } catch (error: any) {
      console.error('[Auth] Sign in error:', error);
      sessionStorage.removeItem(REDIRECT_IN_PROGRESS_KEY);
      setIsAuthenticating(false);
      throw error;
    } finally {
      // Only set to false for popup flow (redirect flow won't reach here)
      if (!isMobileDevice()) {
        setIsAuthenticating(false);
      }
    }
  }, []);

  // ============================================
  // LOGOUT
  // ============================================
  const logout = useCallback(async () => {
    try {
      await signOut(auth);
      console.log('[Auth] ✅ Logged out');
    } catch (error) {
      console.error('[Auth] Logout error:', error);
      throw error;
    }
  }, []);

  // ============================================
  // CONTEXT VALUE
  // ============================================
  const value: AuthContextType = {
    user,
    appUser,
    loading: loading || !redirectChecked, // Include redirect check in loading state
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
