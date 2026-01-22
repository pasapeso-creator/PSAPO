import React, { useState, useEffect } from 'react';
import { 
  sendAdminNotification, 
  broadcastNotification, 
  getAdminSentNotifications 
} from '../../services/notificationService';
import { getAllUsers } from '../../services/adminService';
import { AppUser, AppNotification } from '../../types';
import { useToast } from '../Toast';
import {
  Bell,
  Send,
  Users,
  User,
  Search,
  Loader2,
  RefreshCw,
  MessageSquare,
  Calendar,
  Check,
  X,
  Megaphone
} from 'lucide-react';

const NotificationsTab: React.FC = () => {
  const { showToast } = useToast();
  const [users, setUsers] = useState<AppUser[]>([]);
  const [sentNotifications, setSentNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  // Form State
  const [targetType, setTargetType] = useState<'single' | 'broadcast'>('single');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');

  // User dropdown
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [usersData, notificationsData] = await Promise.all([
        getAllUsers(),
        getAdminSentNotifications()
      ]);
      setUsers(usersData);
      setSentNotifications(notificationsData);
    } catch (error) {
      console.error('Error fetching data:', error);
      showToast('حدث خطأ في جلب البيانات', 'error');
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredUsers = users.filter(user =>
    user.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedUser = users.find(u => u.uid === selectedUserId);

  const handleSend = async () => {
    if (!title.trim() || !message.trim()) {
      showToast('يرجى ملء جميع الحقول', 'error');
      return;
    }

    if (targetType === 'single' && !selectedUserId) {
      showToast('يرجى اختيار المستخدم', 'error');
      return;
    }

    setSending(true);
    try {
      if (targetType === 'single') {
        await sendAdminNotification(selectedUserId, title, message);
        showToast(`تم إرسال الإشعار إلى ${selectedUser?.displayName}`, 'success');
      } else {
        const userIds = users.map(u => u.uid);
        const count = await broadcastNotification(title, message, userIds);
        showToast(`تم إرسال الإشعار إلى ${count} مستخدم`, 'success');
      }

      // Reset form
      setTitle('');
      setMessage('');
      setSelectedUserId('');
      setSearchQuery('');
      
      // Refresh sent notifications
      fetchData();
    } catch (error) {
      console.error('Error sending notification:', error);
      showToast('حدث خطأ في إرسال الإشعار', 'error');
    }
    setSending(false);
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  return (
    <div className="space-y-6">
      {/* Send Notification Card */}
      <div className="bg-slate-800/50 rounded-2xl p-6 border border-slate-700/50">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-blue-500/10 rounded-xl">
            <Send className="w-6 h-6 text-blue-400" />
          </div>
          <h2 className="text-xl font-bold text-white">إرسال إشعار جديد</h2>
        </div>

        {/* Target Type Selector */}
        <div className="flex gap-3 mb-6">
          <button
            onClick={() => setTargetType('single')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-medium transition-colors ${
              targetType === 'single'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-700/50 text-slate-400 hover:bg-slate-700'
            }`}
          >
            <User className="w-5 h-5" />
            <span>مستخدم واحد</span>
          </button>
          <button
            onClick={() => setTargetType('broadcast')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-medium transition-colors ${
              targetType === 'broadcast'
                ? 'bg-purple-600 text-white'
                : 'bg-slate-700/50 text-slate-400 hover:bg-slate-700'
            }`}
          >
            <Megaphone className="w-5 h-5" />
            <span>جميع المستخدمين</span>
          </button>
        </div>

        {/* User Selector (for single user) */}
        {targetType === 'single' && (
          <div className="mb-4 relative">
            <label className="block text-slate-400 text-sm mb-2">اختر المستخدم</label>
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
              <input
                type="text"
                value={selectedUser ? selectedUser.displayName : searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSelectedUserId('');
                  setShowUserDropdown(true);
                }}
                onFocus={() => setShowUserDropdown(true)}
                placeholder="ابحث عن المستخدم..."
                className="w-full bg-slate-800 border border-slate-600 rounded-xl pr-10 pl-4 py-3 text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
              />
              {selectedUserId && (
                <button
                  onClick={() => {
                    setSelectedUserId('');
                    setSearchQuery('');
                  }}
                  className="absolute left-3 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-700 rounded"
                >
                  <X className="w-4 h-4 text-slate-400" />
                </button>
              )}
            </div>

            {/* User Dropdown */}
            {showUserDropdown && !selectedUserId && (
              <div className="absolute z-20 w-full mt-1 bg-slate-800 border border-slate-600 rounded-xl max-h-60 overflow-y-auto shadow-xl">
                {loading ? (
                  <div className="p-4 flex items-center justify-center">
                    <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />
                  </div>
                ) : filteredUsers.length === 0 ? (
                  <div className="p-4 text-center text-slate-500">لا يوجد نتائج</div>
                ) : (
                  filteredUsers.slice(0, 10).map((user) => (
                    <button
                      key={user.uid}
                      onClick={() => {
                        setSelectedUserId(user.uid);
                        setSearchQuery('');
                        setShowUserDropdown(false);
                      }}
                      className="w-full flex items-center gap-3 p-3 hover:bg-slate-700/50 transition-colors text-right"
                    >
                      {user.photoURL ? (
                        <img src={user.photoURL} alt={user.displayName} className="w-8 h-8 rounded-full" />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-slate-600 flex items-center justify-center">
                          <User className="w-4 h-4 text-slate-400" />
                        </div>
                      )}
                      <div className="flex-1">
                        <p className="text-white font-medium">{user.displayName}</p>
                        <p className="text-slate-500 text-xs">{user.email}</p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* Broadcast Info */}
        {targetType === 'broadcast' && (
          <div className="mb-4 p-4 bg-purple-500/10 border border-purple-500/20 rounded-xl">
            <div className="flex items-center gap-2 text-purple-400">
              <Users className="w-5 h-5" />
              <span>سيتم إرسال الإشعار إلى <strong>{users.length}</strong> مستخدم</span>
            </div>
          </div>
        )}

        {/* Title */}
        <div className="mb-4">
          <label className="block text-slate-400 text-sm mb-2">عنوان الإشعار</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="مثال: إشعار مهم 📢"
            className="w-full bg-slate-800 border border-slate-600 rounded-xl px-4 py-3 text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        {/* Message */}
        <div className="mb-6">
          <label className="block text-slate-400 text-sm mb-2">نص الإشعار</label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="اكتب رسالتك هنا..."
            rows={4}
            className="w-full bg-slate-800 border border-slate-600 rounded-xl px-4 py-3 text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 resize-none"
          />
        </div>

        {/* Send Button */}
        <button
          onClick={handleSend}
          disabled={sending || !title.trim() || !message.trim() || (targetType === 'single' && !selectedUserId)}
          className={`w-full py-3 rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${
            targetType === 'broadcast'
              ? 'bg-purple-600 hover:bg-purple-500 text-white'
              : 'bg-blue-600 hover:bg-blue-500 text-white'
          }`}
        >
          {sending ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Send className="w-5 h-5" />
          )}
          {sending ? 'جاري الإرسال...' : 'إرسال الإشعار'}
        </button>
      </div>

      {/* Sent Notifications History */}
      <div className="bg-slate-800/50 rounded-2xl p-6 border border-slate-700/50">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/10 rounded-xl">
              <MessageSquare className="w-6 h-6 text-emerald-400" />
            </div>
            <h2 className="text-xl font-bold text-white">الإشعارات المرسلة</h2>
          </div>
          <button
            onClick={fetchData}
            disabled={loading}
            className="p-2 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors"
          >
            <RefreshCw className={`w-4 h-4 text-slate-400 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {loading ? (
          <div className="p-8 flex items-center justify-center">
            <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
          </div>
        ) : sentNotifications.length === 0 ? (
          <div className="p-8 text-center">
            <Bell className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-500">لم يتم إرسال أي إشعارات بعد</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {sentNotifications.map((notification) => (
              <div 
                key={notification.id}
                className="p-4 bg-slate-900/50 rounded-xl border border-slate-700/50"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <h4 className="text-white font-medium mb-1">{notification.title}</h4>
                    <p className="text-slate-400 text-sm">{notification.message}</p>
                  </div>
                  <span className="text-xs text-slate-500 whitespace-nowrap flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {formatDate(notification.createdAt)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationsTab;
