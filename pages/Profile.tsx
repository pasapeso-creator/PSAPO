import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { getUserUsageHistory, getActionDisplayName } from '../services/usageService';
import { isSubscriptionActive } from '../services/userService';
import { UsageRecord } from '../types';
import { 
  User, 
  Crown, 
  Zap, 
  Clock, 
  LogOut, 
  Sparkles,
  FileText,
  Calendar,
  TrendingUp,
  Loader2,
  Award,
  Presentation,
  PenTool,
  FileSpreadsheet,
  ChevronRight,
  Star
} from 'lucide-react';

const Profile: React.FC = () => {
  const { appUser, logout, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [usageHistory, setUsageHistory] = useState<UsageRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUsageHistory = async () => {
      if (appUser) {
        try {
          const history = await getUserUsageHistory(appUser.uid);
          setUsageHistory(history);
        } catch (error) {
          console.error('Error fetching usage history:', error);
        }
      }
      setLoading(false);
    };

    fetchUsageHistory();
  }, [appUser]);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
      </div>
    );
  }

  if (!appUser) {
    navigate('/login');
    return null;
  }

  const subscriptionActive = isSubscriptionActive(appUser);
  const accountTypeLabel = {
    free: 'مجاني',
    monthly: 'شهري',
    quarterly: 'ربع سنوي',
  }[appUser.accountType];

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('ar-EG', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(date);
  };

  const formatTime = (date: Date) => {
    return new Intl.DateTimeFormat('ar-EG', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  const getActionIcon = (action: string) => {
    const icons: Record<string, React.ReactNode> = {
      assignment: <FileText className="w-5 h-5" />,
      report: <Award className="w-5 h-5" />,
      presentation: <Presentation className="w-5 h-5" />,
      quiz: <PenTool className="w-5 h-5" />,
      sheet: <FileSpreadsheet className="w-5 h-5" />,
    };
    return icons[action] || <FileText className="w-5 h-5" />;
  };

  const getActionColor = (action: string) => {
    const colors: Record<string, string> = {
      assignment: 'from-emerald-500 to-teal-500',
      report: 'from-blue-500 to-cyan-500',
      presentation: 'from-purple-500 to-pink-500',
      quiz: 'from-red-500 to-rose-500',
      sheet: 'from-orange-500 to-amber-500',
    };
    return colors[action] || 'from-slate-500 to-slate-600';
  };

  // Get greeting based on time
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'صباح الخير';
    if (hour < 18) return 'مساء الخير';
    return 'مساء الخير';
  };

  // Get first name
  const firstName = appUser.displayName.split(' ')[0];

  // Calculate stats
  const workStats = {
    total: usageHistory.length,
    assignment: usageHistory.filter(r => r.action === 'assignment').length,
    report: usageHistory.filter(r => r.action === 'report').length,
    presentation: usageHistory.filter(r => r.action === 'presentation').length,
    quiz: usageHistory.filter(r => r.action === 'quiz').length,
    sheet: usageHistory.filter(r => r.action === 'sheet').length,
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 animate-fade-in-up">
      
      {/* Welcome Header */}
      <div className="relative bg-gradient-to-br from-slate-900 via-blue-950/50 to-slate-900 rounded-3xl p-8 mb-8 border border-slate-700/50 overflow-hidden">
        {/* Background Decorations */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-60 h-60 bg-purple-500/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          {[...Array(3)].map((_, i) => (
            <div
              key={i}
              className="absolute w-64 h-64 border border-blue-500/10 rounded-full"
              style={{
                transform: `scale(${1 + i * 0.3})`,
                animation: `pulse ${3 + i}s ease-in-out infinite`,
              }}
            />
          ))}
        </div>
        
        <div className="relative flex flex-col md:flex-row items-center gap-6">
          {/* Avatar with Glow */}
          <div className="relative group">
            <div className="absolute -inset-3 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full blur-lg opacity-40 group-hover:opacity-60 transition-opacity animate-pulse" />
            {appUser.photoURL ? (
              <img 
                src={appUser.photoURL} 
                alt={appUser.displayName}
                className="relative w-28 h-28 md:w-32 md:h-32 rounded-full object-cover border-4 border-slate-800 shadow-2xl"
              />
            ) : (
              <div className="relative w-28 h-28 md:w-32 md:h-32 rounded-full bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center border-4 border-slate-800 shadow-2xl">
                <span className="text-4xl font-bold text-white">{firstName[0]}</span>
              </div>
            )}
            
            {/* Subscription Badge */}
            {subscriptionActive && (
              <div className="absolute -bottom-2 -right-2 bg-gradient-to-r from-yellow-400 to-orange-500 p-2.5 rounded-full shadow-lg border-2 border-slate-900">
                <Crown className="w-5 h-5 text-white" fill="currentColor" />
              </div>
            )}
          </div>

          {/* Welcome Message */}
          <div className="text-center md:text-right flex-1">
            <p className="text-blue-400 text-sm font-medium mb-1 flex items-center justify-center md:justify-start gap-2">
              <Sparkles className="w-4 h-4" />
              {getGreeting()}
            </p>
            <h1 className="text-3xl md:text-4xl font-black text-white mb-2">
              مرحباً، <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">{firstName}</span>! 👋
            </h1>
            <p className="text-slate-400">{appUser.email}</p>
            
            {/* Account Type */}
            <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full mt-4 text-sm font-medium ${
              subscriptionActive 
                ? 'bg-gradient-to-r from-purple-500/20 to-blue-500/20 text-purple-300 border border-purple-500/30'
                : 'bg-slate-800 text-slate-400 border border-slate-700'
            }`}>
              {subscriptionActive ? (
                <>
                  <Star className="w-4 h-4 fill-current" />
                  <span>مشترك {accountTypeLabel}</span>
                </>
              ) : (
                <>
                  <User className="w-4 h-4" />
                  <span>حساب مجاني</span>
                </>
              )}
            </div>
          </div>

          {/* Logout Button */}
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-5 py-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl border border-red-500/20 transition-all hover:scale-105"
          >
            <LogOut className="w-4 h-4" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {/* Credits Available */}
        <div className="bg-gradient-to-br from-blue-600/20 to-blue-800/10 rounded-2xl p-5 border border-blue-500/20 hover:border-blue-500/40 transition-colors group">
          <div className="flex items-center justify-between mb-3">
            <div className="p-2.5 bg-blue-500/20 rounded-xl group-hover:bg-blue-500/30 transition-colors">
              <Zap className="w-5 h-5 text-blue-400" />
            </div>
            <span className="text-3xl font-black text-white">{appUser.credits}</span>
          </div>
          <h3 className="text-blue-300 font-medium text-sm">النقاط المتاحة</h3>
        </div>

        {/* Credits Used */}
        <div className="bg-gradient-to-br from-purple-600/20 to-purple-800/10 rounded-2xl p-5 border border-purple-500/20 hover:border-purple-500/40 transition-colors group">
          <div className="flex items-center justify-between mb-3">
            <div className="p-2.5 bg-purple-500/20 rounded-xl group-hover:bg-purple-500/30 transition-colors">
              <TrendingUp className="w-5 h-5 text-purple-400" />
            </div>
            <span className="text-3xl font-black text-white">{appUser.totalCreditsUsed}</span>
          </div>
          <h3 className="text-purple-300 font-medium text-sm">النقاط المستهلكة</h3>
        </div>

        {/* Total Works */}
        <div className="bg-gradient-to-br from-emerald-600/20 to-emerald-800/10 rounded-2xl p-5 border border-emerald-500/20 hover:border-emerald-500/40 transition-colors group">
          <div className="flex items-center justify-between mb-3">
            <div className="p-2.5 bg-emerald-500/20 rounded-xl group-hover:bg-emerald-500/30 transition-colors">
              <FileText className="w-5 h-5 text-emerald-400" />
            </div>
            <span className="text-3xl font-black text-white">{workStats.total}</span>
          </div>
          <h3 className="text-emerald-300 font-medium text-sm">إجمالي الأعمال</h3>
        </div>

        {/* Subscription Expiry */}
        <div className="bg-gradient-to-br from-amber-600/20 to-amber-800/10 rounded-2xl p-5 border border-amber-500/20 hover:border-amber-500/40 transition-colors group">
          <div className="flex items-center justify-between mb-3">
            <div className="p-2.5 bg-amber-500/20 rounded-xl group-hover:bg-amber-500/30 transition-colors">
              <Calendar className="w-5 h-5 text-amber-400" />
            </div>
          </div>
          <p className="text-lg font-bold text-white mb-1">
            {appUser.subscriptionExpiresAt 
              ? formatDate(appUser.subscriptionExpiresAt)
              : '---'
            }
          </p>
          <h3 className="text-amber-300 font-medium text-sm">انتهاء الاشتراك</h3>
        </div>
      </div>

      {/* Work Breakdown */}
      {workStats.total > 0 && (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 mb-8">
          <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <Award className="w-5 h-5 text-blue-400" />
            ملخص أعمالك
          </h2>
          <div className="grid grid-cols-5 gap-3">
            {[
              { key: 'assignment', label: 'واجبات', count: workStats.assignment },
              { key: 'report', label: 'تقارير', count: workStats.report },
              { key: 'presentation', label: 'عروض', count: workStats.presentation },
              { key: 'quiz', label: 'كويزات', count: workStats.quiz },
              { key: 'sheet', label: 'شيتات', count: workStats.sheet },
            ].map((item) => (
              <div 
                key={item.key}
                className={`text-center p-4 rounded-xl bg-gradient-to-br ${getActionColor(item.key)} bg-opacity-10 border border-white/5`}
              >
                <div className="text-white mb-2">{getActionIcon(item.key)}</div>
                <p className="text-2xl font-black text-white">{item.count}</p>
                <p className="text-white/70 text-xs">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Usage History */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Clock className="w-5 h-5 text-blue-400" />
            <h2 className="text-lg font-bold text-white">سجل الأعمال</h2>
          </div>
          <span className="text-slate-500 text-sm">{workStats.total} عمل</span>
        </div>

        {usageHistory.length === 0 ? (
          <div className="p-16 text-center">
            <div className="w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-6">
              <FileText className="w-10 h-10 text-slate-600" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">لا يوجد أعمال بعد</h3>
            <p className="text-slate-500 mb-6">ابدأ باستخدام خدماتنا وستظهر أعمالك هنا</p>
            <button
              onClick={() => navigate('/start')}
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-medium transition-colors"
            >
              ابدأ الآن
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
            {usageHistory.map((record, index) => (
              <div 
                key={record.id}
                className="px-6 py-4 hover:bg-slate-800/50 transition-colors flex items-center justify-between group"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-xl bg-gradient-to-br ${getActionColor(record.action)} shadow-lg`}>
                    <div className="text-white">{getActionIcon(record.action)}</div>
                  </div>
                  <div>
                    <p className="text-white font-medium text-lg">
                      {getActionDisplayName(record.action)}
                    </p>
                    {record.details && (
                      <p className="text-slate-500 text-sm max-w-md truncate">{record.details}</p>
                    )}
                  </div>
                </div>
                <div className="text-left">
                  <p className="text-blue-400 font-bold">-{record.creditsUsed} نقطة</p>
                  <p className="text-slate-500 text-sm">
                    {formatDate(record.createdAt)} • {formatTime(record.createdAt)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Profile;
