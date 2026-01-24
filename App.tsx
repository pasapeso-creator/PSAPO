import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import { ToastProvider, useToast } from './components/Toast';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';

// Pages
import Assignment from './pages/Assignment';
import Report from './pages/Report';
import PresentationPage from './pages/PresentationPage';
import Quiz from './pages/Quiz';
import Sheet from './pages/Sheet';
import Subscription from './pages/Subscription';
import Settings from './pages/Settings';
import Home from './pages/Home';
import ServicesSelector from './pages/ServicesSelector';
import Login from './pages/Login';
import Profile from './pages/Profile';
import AdminDashboard from './pages/AdminDashboard';
import Footer from './components/Footer';

// Services
import { updateUserCredits } from './services/userService';
import { recordUsage } from './services/usageService';
import { createPaymentRequest, hasPendingRequest } from './services/paymentService';
import { subscribeToNotifications } from './services/notificationService';

// Types
import { AppRoute } from './types';

const AppLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { showToast } = useToast();
  const { appUser, refreshUserData } = useAuth(); // Removed 'user' as it wasn't used in effect deps effectively

  // Check pending request status
  const [pendingRequest, setPendingRequest] = useState(false);

  useEffect(() => {
    const checkPending = async () => {
      if (appUser) {
        const pending = await hasPendingRequest(appUser.uid);
        setPendingRequest(pending);
      }
    };
    checkPending();
  }, [appUser]);

  // Listen for Supabase Realtime notifications
  useEffect(() => {
    if (!appUser) return;

    const { unsubscribe } = subscribeToNotifications(appUser.uid, (notifications) => {
        // Since subscribeToNotifications returns ALL notifications on change, 
        // we might want to check for *new* ones to toast, but for now let's just toast the latest if it's new.
        // Or simpler: The callback is called with the full list. 
        // We can just rely on the fact that this is a migration and we might not need to toast every existing one on load.
        // Actually, let's toast only if we detect a change that implies a new notification.
        // A better approach for the toast is handled by the action creator or we just listen to INSERT events specifically if we wanted to toast.
        // For migration simplicity: we won't auto-toast everything on load to avoid spam.
        // Only toast if it's a *real-time* insert? 
        // The service helper `subscribeToNotifications` fetches all.
        
        // Let's just log for now to confirm it works without FCM
        console.log("Notifications updated:", notifications.length);
    });
    
    return () => {
      unsubscribe();
    };
  }, [appUser]);

  // Map current path to AppRoute
  const getAppRouteFromPath = (path: string): AppRoute => {
    switch (path) {
      case '/': return AppRoute.HOME;
      case '/start': return AppRoute.HOME;
      case '/assignment': return AppRoute.ASSIGNMENT;
      case '/report': return AppRoute.REPORT;
      case '/presentation': return AppRoute.PRESENTATION;
      case '/quiz': return AppRoute.QUIZ;
      case '/sheet': return AppRoute.SHEET;
      case '/subscription': return AppRoute.SUBSCRIPTION;
      case '/settings': return AppRoute.SETTINGS;
      case '/login': return AppRoute.LOGIN;
      case '/profile': return AppRoute.PROFILE;
      case '/admin': return AppRoute.ADMIN;
      default: return AppRoute.HOME;
    }
  };

  const handleNavigate = (route: AppRoute) => {
    const pathMap: Record<AppRoute, string> = {
      [AppRoute.HOME]: '/',
      [AppRoute.ASSIGNMENT]: '/assignment',
      [AppRoute.REPORT]: '/report',
      [AppRoute.PRESENTATION]: '/presentation',
      [AppRoute.QUIZ]: '/quiz',
      [AppRoute.SHEET]: '/sheet',
      [AppRoute.SUBSCRIPTION]: '/subscription',
      [AppRoute.SETTINGS]: '/settings',
      [AppRoute.LOGIN]: '/login',
      [AppRoute.PROFILE]: '/profile',
      [AppRoute.ADMIN]: '/admin',
    };
    navigate(pathMap[route]);
  };

  const handleDeductCredits = async (action?: 'assignment' | 'report' | 'presentation' | 'quiz' | 'sheet') => {
    if (!appUser) {
      showToast("يجب تسجيل الدخول أولاً", "error");
      navigate('/login');
      return false;
    }

    if (appUser.credits > 0) {
      try {
        const success = await updateUserCredits(appUser.uid, 1);
        if (success && action) {
          await recordUsage(appUser.uid, action, 1);
        }
        await refreshUserData();
        return success;
      } catch (error) {
        console.error('Error deducting credits:', error);
        showToast("حدث خطأ في خصم النقاط", "error");
        return false;
      }
    } else {
      showToast("رصيدك خلص يا بطل! اشحن عشان تكمل", "error");
      navigate('/subscription');
      return false;
    }
  };

  const handleRequestSubscription = async (phone: string, plan: 'monthly' | 'quarterly') => {
    if (!appUser) {
      showToast("يجب تسجيل الدخول أولاً", "error");
      navigate('/login');
      return;
    }

    try {
      await createPaymentRequest(
        appUser.uid,
        appUser.email,
        appUser.displayName,
        phone,
        plan
      );
      setPendingRequest(true);
      showToast("تم استلام طلبك وهنراجعه فوراً", "success", 4000, "/logo.png");
    } catch (error) {
      console.error('Error creating payment request:', error);
      showToast("حدث خطأ في إرسال الطلب", "error");
    }
  };

  const isSubscribed = appUser?.accountType !== 'free';

  // Don't show sidebar on login page
  const showSidebar = location.pathname !== '/login';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-blue-500/30">
      {showSidebar && (
        <Sidebar 
          currentRoute={getAppRouteFromPath(location.pathname)} 
          onNavigate={handleNavigate} 
          isOpen={isSidebarOpen} 
          setIsOpen={setIsSidebarOpen}
        />
      )}
      
      <main className={`transition-all duration-300 ease-in-out ${showSidebar ? 'md:mr-64 p-4 md:p-8 pt-20 md:pt-8' : 'p-0'}`}>
        <div className={`${showSidebar ? 'max-w-6xl mx-auto' : 'w-full'}`}>
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<Login />} />
            
            {/* Protected Routes */}
            <Route path="/" element={
              <ProtectedRoute>
                <Home />
              </ProtectedRoute>
            } />
            <Route path="/start" element={
              <ProtectedRoute>
                <ServicesSelector isSubscribed={isSubscribed} />
              </ProtectedRoute>
            } />
            
            <Route path="/assignment" element={
              <ProtectedRoute>
                <Assignment onDeductCredits={() => handleDeductCredits('assignment')} />
              </ProtectedRoute>
            } />
            <Route path="/report" element={
              <ProtectedRoute>
                <Report onDeductCredits={() => handleDeductCredits('report')} />
              </ProtectedRoute>
            } />
            <Route path="/presentation" element={
              <ProtectedRoute>
                <PresentationPage onDeductCredits={() => handleDeductCredits('presentation')} />
              </ProtectedRoute>
            } />
            <Route path="/quiz" element={
              <ProtectedRoute>
                <Quiz onDeductCredits={() => handleDeductCredits('quiz')} />
              </ProtectedRoute>
            } />
            <Route path="/sheet" element={
              <ProtectedRoute>
                <Sheet onDeductCredits={() => handleDeductCredits('sheet')} />
              </ProtectedRoute>
            } />
            
            <Route 
              path="/subscription" 
              element={
                <ProtectedRoute>
                  <Subscription 
                    userCredits={{ 
                      available: appUser?.credits ?? 0, 
                      isSubscribed: isSubscribed, 
                      pendingRequest: pendingRequest 
                    }} 
                    onRequestSub={handleRequestSubscription} 
                  />
                </ProtectedRoute>
              } 
            />
            
            <Route path="/settings" element={
              <ProtectedRoute>
                <Settings />
              </ProtectedRoute>
            } />

            <Route path="/profile" element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            } />

            {/* Admin Routes */}
            <Route path="/admin" element={
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            } />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
        
        {showSidebar && <Footer />}
      </main>
    </div>
  );
};

const App = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <AppLayout />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
