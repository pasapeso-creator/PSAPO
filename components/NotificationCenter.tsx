import React, { useState, useEffect, useRef } from 'react';
import { Bell, Check, CheckCheck, X, Crown, Sparkles, FileText, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { 
  subscribeToNotifications, 
  markNotificationAsRead, 
  markAllNotificationsAsRead 
} from '../services/notificationService';
import { AppNotification } from '../types';

const NotificationCenter: React.FC = () => {
  const { appUser } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Subscribe to real-time notifications
  useEffect(() => {
    if (!appUser) return;
    
    const unsubscribe = subscribeToNotifications(appUser.uid, (newNotifications) => {
      setNotifications(newNotifications);
    });
    
    return () => unsubscribe();
  }, [appUser]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  const handleMarkAsRead = async (notificationId: string) => {
    try {
      await markNotificationAsRead(notificationId);
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (!appUser) return;
    setLoading(true);
    try {
      await markAllNotificationsAsRead(appUser.uid);
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
    setLoading(false);
  };

  const getNotificationIcon = (type: AppNotification['type']) => {
    switch (type) {
      case 'subscription_approved':
        return <Crown className="w-5 h-5 text-yellow-400" fill="currentColor" />;
      case 'subscription_rejected':
        return <AlertCircle className="w-5 h-5 text-red-400" />;
      case 'generation_complete':
        return <FileText className="w-5 h-5 text-emerald-400" />;
      case 'credits_low':
        return <Sparkles className="w-5 h-5 text-blue-400" />;
      default:
        return <Bell className="w-5 h-5 text-slate-400" />;
    }
  };

  const getNotificationBgColor = (type: AppNotification['type']) => {
    switch (type) {
      case 'subscription_approved':
        return 'from-yellow-500/20 to-orange-500/20 border-yellow-500/30';
      case 'subscription_rejected':
        return 'from-red-500/20 to-rose-500/20 border-red-500/30';
      case 'generation_complete':
        return 'from-emerald-500/20 to-teal-500/20 border-emerald-500/30';
      case 'credits_low':
        return 'from-blue-500/20 to-cyan-500/20 border-blue-500/30';
      default:
        return 'from-slate-700 to-slate-800 border-slate-600';
    }
  };

  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return 'الآن';
    if (diffInSeconds < 3600) return `منذ ${Math.floor(diffInSeconds / 60)} دقيقة`;
    if (diffInSeconds < 86400) return `منذ ${Math.floor(diffInSeconds / 3600)} ساعة`;
    return `منذ ${Math.floor(diffInSeconds / 86400)} يوم`;
  };

  if (!appUser) return null;

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Notification Bell Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2.5 rounded-xl bg-slate-800/50 hover:bg-slate-700/50 border border-slate-700/50 transition-all duration-200 group"
      >
        <Bell className={`w-5 h-5 transition-colors ${isOpen ? 'text-blue-400' : 'text-slate-400 group-hover:text-white'}`} />
        
        {/* Unread Badge */}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1.5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute left-0 md:right-0 md:left-auto top-full mt-2 w-80 md:w-96 bg-slate-900 rounded-2xl border border-slate-700/50 shadow-2xl overflow-hidden z-50 animate-fade-in-up">
          {/* Header */}
          <div className="px-4 py-3 bg-slate-800/50 border-b border-slate-700/50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-blue-400" />
              <h3 className="font-bold text-white">الإشعارات</h3>
              {unreadCount > 0 && (
                <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full">
                  {unreadCount} جديد
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllAsRead}
                disabled={loading}
                className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 transition-colors"
              >
                <CheckCheck className="w-4 h-4" />
                قراءة الكل
              </button>
            )}
          </div>

          {/* Notifications List */}
          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-8 text-center">
                <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Bell className="w-8 h-8 text-slate-600" />
                </div>
                <p className="text-slate-500">لا توجد إشعارات</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-800/50">
                {notifications.slice(0, 10).map((notification) => (
                  <div
                    key={notification.id}
                    className={`p-4 hover:bg-slate-800/30 transition-colors cursor-pointer ${
                      !notification.read ? 'bg-blue-500/5' : ''
                    }`}
                    onClick={() => notification.id && !notification.read && handleMarkAsRead(notification.id)}
                  >
                    <div className="flex gap-3">
                      {/* Icon */}
                      <div className={`p-2.5 rounded-xl bg-gradient-to-br ${getNotificationBgColor(notification.type)} border flex-shrink-0`}>
                        {getNotificationIcon(notification.type)}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-white font-medium text-sm leading-tight">
                            {notification.title}
                          </p>
                          {!notification.read && (
                            <span className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-1.5" />
                          )}
                        </div>
                        <p className="text-slate-400 text-xs mt-1 leading-relaxed">
                          {notification.message}
                        </p>
                        <p className="text-slate-500 text-xs mt-2">
                          {formatTimeAgo(notification.createdAt)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          {notifications.length > 10 && (
            <div className="px-4 py-3 bg-slate-800/30 border-t border-slate-700/50 text-center">
              <p className="text-xs text-slate-500">
                تظهر آخر 10 إشعارات
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationCenter;
