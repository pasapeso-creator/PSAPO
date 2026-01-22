import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AppRoute } from '../types';
import { useToast } from './Toast';
import { useAuth } from '../contexts/AuthContext';
import NotificationCenter from './NotificationCenter';
import { 
  FileText, 
  Award, 
  PenTool, 
  CreditCard, 
  LayoutDashboard, 
  Menu, 
  X, 
  HelpCircle, 
  FileSpreadsheet, 
  Presentation as PresentationIcon, 
  Crown,
  User,
  Shield,
  LogOut,
  Archive
} from 'lucide-react';

interface SidebarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  isOpen: boolean;
  setIsOpen: (val: boolean) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentRoute, onNavigate, isOpen, setIsOpen }) => {
  const { showToast } = useToast();
  const { appUser, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const credits = appUser?.credits ?? 0;
  const isSubscribed = appUser?.accountType !== 'free';
  const userName = appUser?.displayName || 'مستخدم';
  const userPhoto = appUser?.photoURL;

  const menuItems = [
    { id: AppRoute.HOME, label: 'الرئيسية', icon: <LayoutDashboard size={18} /> },
    { id: AppRoute.ASSIGNMENT, label: 'توليد Assignment', icon: <FileText size={18} /> },
    { id: AppRoute.REPORT, label: 'توليد Report', icon: <Award size={18} /> },
    { id: AppRoute.PRESENTATION, label: 'توليد Presentation', icon: <PresentationIcon size={18} /> },
    { id: AppRoute.QUIZ, label: 'حل Quiz', icon: <PenTool size={18} /> },
    { id: AppRoute.SHEET, label: 'حل Sheet', icon: <FileSpreadsheet size={18} /> },
    { id: AppRoute.SETTINGS, label: 'الاعدادات والمساعدة', icon: <HelpCircle size={18} /> },
    { id: AppRoute.SUBSCRIPTION, label: 'الاشتراك', icon: <CreditCard size={18} /> },
  ];

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      showToast('حدث خطأ في تسجيل الخروج', 'error');
    }
  };

  return (
    <>
      {/* Mobile Overlay Backdrop */}
      {isOpen && (
        <div 
          className="md:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-30 transition-opacity duration-300"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Mobile Toggle */}
      <div className="md:hidden fixed top-4 right-4 z-50">
        <button 
          onClick={() => setIsOpen(!isOpen)}
          className={`
            p-3 rounded-2xl text-white shadow-xl transition-all duration-300
            ${isOpen 
              ? 'bg-red-500/90 hover:bg-red-600 rotate-90' 
              : 'bg-gradient-to-br from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500'}
          `}
        >
          {isOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Sidebar Container */}
      <div className={`
        fixed top-0 right-0 h-full w-72 md:w-64 bg-slate-900/98 backdrop-blur-xl border-l border-slate-800/50 z-40 transform transition-all duration-300 ease-in-out shadow-2xl
        ${isOpen ? 'translate-x-0' : 'translate-x-full md:translate-x-0'}
      `}>
        <div className="p-5 flex flex-col h-full">
          
          {/* Logo & Notifications */}
          <div className="flex items-center justify-between gap-3 mb-8 pb-6 border-b border-slate-800/50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 flex items-center justify-center">
                <img src="/logo.png" alt="PESO AI" className="w-full h-full object-contain" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-white tracking-tight">
                  PESO <span className="text-blue-400">Ai</span>
                </h1>
                <span className="text-[10px] text-slate-500 font-medium tracking-widest uppercase">Helper</span>
              </div>
            </div>
            
            {/* Notification Center */}
            <NotificationCenter />
          </div>

          {/* Menu - Clean */}
          <div className="flex-1 space-y-1 overflow-y-auto">
            {menuItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  if ((item.id === AppRoute.SHEET || item.id === AppRoute.PRESENTATION) && !isSubscribed) {
                    showToast("عفواً، هذه الميزة للمشتركين فقط 👑", "error");
                    if (window.innerWidth < 768) setIsOpen(false);
                    return;
                  }
                  onNavigate(item.id);
                  if (window.innerWidth < 768) setIsOpen(false);
                }}
                className={`
                  w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200
                  ${currentRoute === item.id 
                    ? 'bg-blue-600 text-white' 
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-white'}
                `}
              >
                <span className={currentRoute === item.id ? 'text-white' : 'text-slate-500'}>
                  {item.icon}
                </span>
                <span className="text-sm font-medium font-lalezar tracking-wide flex-1 text-right">{item.label}</span>
                
                {/* Premium Badge */}
                {(item.id === AppRoute.SHEET || item.id === AppRoute.PRESENTATION) && (
                  <Crown size={14} className="text-amber-400" />
                )}
              </button>
            ))}

            {/* Profile Link */}
            <button
              onClick={() => {
                onNavigate(AppRoute.PROFILE);
                if (window.innerWidth < 768) setIsOpen(false);
              }}
              className={`
                w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200
                ${currentRoute === AppRoute.PROFILE 
                  ? 'bg-blue-600 text-white' 
                  : 'text-slate-400 hover:bg-slate-800/50 hover:text-white'}
              `}
            >
              <span className={currentRoute === AppRoute.PROFILE ? 'text-white' : 'text-slate-500'}>
                <User size={18} />
              </span>
              <span className="text-sm font-medium font-lalezar tracking-wide flex-1 text-right">الملف الشخصي</span>
            </button>

            {/* Admin Dashboard Link - Only for admins */}
            {isAdmin && (
              <button
                onClick={() => {
                  onNavigate(AppRoute.ADMIN);
                  if (window.innerWidth < 768) setIsOpen(false);
                }}
                className={`
                  w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200
                  ${currentRoute === AppRoute.ADMIN 
                    ? 'bg-purple-600 text-white' 
                    : 'text-purple-400 hover:bg-purple-500/10 hover:text-purple-300'}
                `}
              >
                <Shield size={18} />
                <span className="text-sm font-medium font-lalezar tracking-wide flex-1 text-right">لوحة الأدمن</span>
              </button>
            )}
          </div>

          {/* User Profile Widget */}
          <div className="mt-auto pt-4 border-t border-slate-800/50">
            <div className="bg-slate-800/50 rounded-xl p-4">
              <div className="flex items-center gap-3 mb-3">
                {userPhoto ? (
                  <img src={userPhoto} alt={userName} className="w-10 h-10 rounded-full object-cover" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center">
                    <User className="w-5 h-5 text-slate-400" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-white font-bold text-sm truncate">{userName}</p>
                  <p className="text-slate-500 text-xs">
                    {isSubscribed ? (
                      <span className="text-amber-400 flex items-center gap-1">
                        <Crown size={10} /> مشترك
                      </span>
                    ) : 'حساب مجاني'}
                  </p>
                </div>
              </div>

              <div className="flex justify-between items-center mb-2">
                <span className="text-slate-500 text-[10px]">رصيدك الحالي</span>
                <span className="text-amber-400 font-bold text-sm">{credits} نقطة</span>
              </div>
              <div className="w-full bg-slate-700/50 h-1.5 rounded-full overflow-hidden mb-3">
                <div 
                  className="bg-blue-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${Math.min((credits / 100) * 100, 100)}%` }}
                ></div>
              </div>

              <div className="flex gap-2">
                <button 
                  onClick={() => onNavigate(AppRoute.SUBSCRIPTION)}
                  className="flex-1 text-xs font-bold text-white py-2 rounded-lg transition-all hover:opacity-90 flex items-center justify-center gap-1"
                  style={{
                    background: 'linear-gradient(135deg, #3B82F6 0%, #8B5CF6 100%)',
                  }}
                >
                  <CreditCard size={12} />
                  <span>شحن</span>
                </button>
                <button 
                  onClick={handleLogout}
                  className="px-3 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors"
                  title="تسجيل الخروج"
                >
                  <LogOut size={14} />
                </button>
              </div>
            </div>
          </div>

        </div>
      </div>
    </>
  );
};

export default Sidebar;
