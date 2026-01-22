import React, { createContext, useContext, useState, useCallback } from 'react';
import { X, CheckCircle, AlertCircle, Info, Sparkles, Crown, Zap } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info' | 'premium' | 'generation';

interface Toast {
  id: number;
  message: string;
  type: ToastType;
  title?: string;
  showLogo?: boolean;
}

interface ToastContextType {
  showToast: (message: string, type: ToastType, duration?: number, title?: string, showLogo?: boolean) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((
    message: string, 
    type: ToastType, 
    duration: number = 4000, 
    title?: string,
    showLogo: boolean = false
  ) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type, title, showLogo }]);

    setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, duration);
  }, []);

  const removeToast = (id: number) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  };

  const getToastStyles = (type: ToastType) => {
    switch (type) {
      case 'success':
        return 'bg-gradient-to-r from-slate-900 to-emerald-950/50 border-emerald-500/50';
      case 'error':
        return 'bg-gradient-to-r from-slate-900 to-red-950/50 border-red-500/50';
      case 'info':
        return 'bg-gradient-to-r from-slate-900 to-blue-950/50 border-blue-500/50';
      case 'premium':
        return 'bg-gradient-to-r from-slate-900 via-purple-950/50 to-slate-900 border-purple-500/50';
      case 'generation':
        return 'bg-gradient-to-r from-slate-900 via-blue-950/50 to-slate-900 border-blue-500/50';
      default:
        return 'bg-slate-900 border-slate-700';
    }
  };

  const getIcon = (type: ToastType, showLogo?: boolean) => {
    if (showLogo) {
      return (
        <img 
          src="/logo.png" 
          alt="PESO AI" 
          className="w-10 h-10 object-contain drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]"
        />
      );
    }

    switch (type) {
      case 'success':
        return (
          <div className="p-2 rounded-full bg-emerald-500/20">
            <CheckCircle className="w-5 h-5 text-emerald-400" />
          </div>
        );
      case 'error':
        return (
          <div className="p-2 rounded-full bg-red-500/20">
            <AlertCircle className="w-5 h-5 text-red-400" />
          </div>
        );
      case 'info':
        return (
          <div className="p-2 rounded-full bg-blue-500/20">
            <Info className="w-5 h-5 text-blue-400" />
          </div>
        );
      case 'premium':
        return (
          <div className="p-2 rounded-full bg-gradient-to-br from-purple-500/20 to-pink-500/20">
            <Crown className="w-5 h-5 text-purple-400" fill="currentColor" />
          </div>
        );
      case 'generation':
        return (
          <div className="relative">
            <div className="absolute -inset-1 bg-blue-500/20 rounded-full blur animate-pulse" />
            <img 
              src="/logo.png" 
              alt="PESO AI" 
              className="relative w-10 h-10 object-contain"
            />
          </div>
        );
      default:
        return (
          <div className="p-2 rounded-full bg-slate-700">
            <Info className="w-5 h-5 text-slate-400" />
          </div>
        );
    }
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed top-5 left-1/2 transform -translate-x-1/2 z-[100] flex flex-col gap-3 w-full max-w-md pointer-events-none px-4">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`
              pointer-events-auto flex items-center gap-4 p-4 rounded-2xl shadow-2xl border backdrop-blur-xl 
              animate-fade-in-down transition-all duration-300 
              ${getToastStyles(toast.type)}
            `}
            style={{
              animation: 'slideInDown 0.4s ease-out, fadeIn 0.3s ease-out',
            }}
          >
            {/* Icon/Logo */}
            {getIcon(toast.type, toast.showLogo)}
            
            {/* Content */}
            <div className="flex-1 min-w-0">
              {toast.title && (
                <p className="text-white font-bold text-sm mb-0.5">{toast.title}</p>
              )}
              <p className={`font-medium leading-relaxed ${toast.title ? 'text-slate-300 text-sm' : 'text-white'}`}>
                {toast.message}
              </p>
            </div>

            {/* Decorative Sparkle for generation/premium */}
            {(toast.type === 'generation' || toast.type === 'premium') && (
              <Sparkles className="w-4 h-4 text-blue-400 animate-pulse" />
            )}

            {/* Close Button */}
            <button 
              onClick={() => removeToast(toast.id)}
              className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
            >
              <X size={16} className="text-slate-400 hover:text-white" />
            </button>
          </div>
        ))}
      </div>

      {/* Toast Animations */}
      <style>{`
        @keyframes slideInDown {
          from {
            transform: translateY(-100%);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
      `}</style>
    </ToastContext.Provider>
  );
};
