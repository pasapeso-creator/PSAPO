import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import Footer from '../components/Footer';

const Login: React.FC = () => {
  const { signInWithGoogle, user, loading, isAuthenticating } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showLogin, setShowLogin] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Get the intended destination (if redirected from protected route)
  const from = (location.state as any)?.from?.pathname || '/';

  // ============================================
  // REDIRECT TO HOME IF ALREADY LOGGED IN
  // ============================================
  useEffect(() => {
    // Only navigate when:
    // 1. We have a user
    // 2. Auth loading is complete
    // 3. No authentication is in progress (prevents race condition)
    if (user && !loading && !isAuthenticating) {
      console.log('[Login] User authenticated, redirecting to:', from);
      navigate(from, { replace: true });
    }
  }, [user, loading, isAuthenticating, navigate, from]);

  // ============================================
  // INTRO ANIMATION TIMING
  // ============================================
  useEffect(() => {
    // Skip intro if we're returning from a redirect
    const isReturningFromRedirect = sessionStorage.getItem('firebase_redirect_in_progress');
    
    if (isReturningFromRedirect || isAuthenticating) {
      // Show login immediately if we're processing a redirect
      setShowLogin(true);
    } else {
      const timer = setTimeout(() => setShowLogin(true), 2500);
      return () => clearTimeout(timer);
    }
  }, [isAuthenticating]);

  // ============================================
  // HANDLE GOOGLE SIGN IN
  // ============================================
  const handleGoogleSignIn = async () => {
    try {
      setIsSigningIn(true);
      setError(null);
      
      await signInWithGoogle();
      
      // Note: For redirect flow, the page will redirect to Google
      // and this code won't continue. The redirect result is handled
      // in AuthContext when the page loads back.
      
    } catch (err: any) {
      console.error('[Login] Sign in error:', err);
      
      // User-friendly error messages
      let errorMessage = 'حدث خطأ في تسجيل الدخول. يرجى المحاولة مرة أخرى.';
      
      if (err.code === 'auth/popup-closed-by-user') {
        errorMessage = 'تم إغلاق نافذة تسجيل الدخول. يرجى المحاولة مرة أخرى.';
      } else if (err.code === 'auth/network-request-failed') {
        errorMessage = 'خطأ في الاتصال. يرجى التحقق من الإنترنت.';
      } else if (err.code === 'auth/cancelled-popup-request') {
        // This is usually fine, don't show error
        errorMessage = '';
      }
      
      if (errorMessage) {
        setError(errorMessage);
      }
      setIsSigningIn(false);
    }
  };

  // ============================================
  // LOADING STATE (Auth initializing or redirect in progress)
  // ============================================
  if (loading || isAuthenticating) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#0a0a0f]">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          <img 
            src="/logo.png" 
            alt="PESO AI" 
            className="w-16 h-16 mx-auto mb-4 animate-pulse"
          />
          <Loader2 className="w-6 h-6 text-blue-400 animate-spin mx-auto mb-3" />
          <p className="text-white/40 text-sm">
            {isAuthenticating ? 'جاري تسجيل الدخول...' : 'جاري التحميل...'}
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] relative overflow-hidden bg-gradient-to-br from-[#1e293b] via-[#0f172a] to-[#020617] flex items-center justify-center supports-[min-height:100dvh]:min-h-[100dvh]">
      

      {/* Main Content */}
      <div className="relative z-10 w-full max-w-md px-6">
        
        <AnimatePresence mode="wait">
          {/* Intro Phase */}
          {!showLogin ? (
            <motion.div
              key="intro"
              className="text-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.5 }}
            >
              {/* Logo */}
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                className="mb-8"
              >
                <img 
                  src="/logo.png" 
                  alt="PESO AI" 
                  className="w-24 h-24 mx-auto"
                />
              </motion.div>

              {/* Brand Name */}
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.6 }}
                className="text-4xl font-bold text-white tracking-tight mb-3"
              >
                PESO <span className="text-blue-400">Ai</span>
              </motion.h1>

              {/* Tagline */}
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6, duration: 0.6 }}
                className="text-white/40 text-sm"
              >
                Your Smart Academic Assistant
              </motion.p>

              {/* Loading indicator */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1.2 }}
                className="mt-12"
              >
                <div className="w-32 h-0.5 mx-auto bg-white/10 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-blue-500 to-purple-500"
                    initial={{ width: "0%" }}
                    animate={{ width: "100%" }}
                    transition={{ duration: 1.5, ease: "easeInOut" }}
                  />
                </div>
              </motion.div>
            </motion.div>
          ) : (
            /* Login Phase */
            <motion.div
              key="login"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="text-center"
            >
              {/* Logo - smaller */}
              <motion.img 
                src="/logo.png" 
                alt="PESO AI" 
                className="w-16 h-16 mx-auto mb-6"
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
              />

              {/* Welcome Text */}
              <h1 className="text-3xl font-lalezar text-white mb-2 tracking-wide">
                مرحباً بك
              </h1>
              <p className="text-white/60 text-lg font-lalezar mb-10 tracking-wide">
                سجل دخولك للمتابعة
              </p>

              {/* Error */}
              <AnimatePresence>
                {error && (
                  <motion.p
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="text-red-400 text-sm mb-4 bg-red-500/10 py-2 px-4 rounded-lg"
                  >
                    {error}
                  </motion.p>
                )}
              </AnimatePresence>

              {/* Google Sign In */}
              <motion.button
                onClick={handleGoogleSignIn}
                disabled={isSigningIn}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                className="w-full py-2.5 px-5 bg-white text-gray-800 rounded-xl font-medium text-sm flex items-center justify-center gap-3 transition-shadow hover:shadow-lg hover:shadow-white/10 disabled:opacity-60"
              >
                {isSigningIn ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                    <span>المتابعة بحساب Google</span>
                  </>
                )}
              </motion.button>

              {/* Terms */}
              <p className="text-white/20 text-xs mt-8 leading-relaxed">
                بالمتابعة، أنت توافق على
                <span className="text-white/40"> شروط الاستخدام </span>
                و
                <span className="text-white/40"> سياسة الخصوصية</span>
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom branding */}
      <motion.div 
        className="absolute bottom-0 left-0 right-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
      >
        <Footer />
      </motion.div>
    </div>
  );
};

export default Login;
