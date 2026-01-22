import React, { useState, useEffect } from 'react';
import { 
  getAllUsers, 
  searchUsers, 
  setUserCredits, 
  toggleAdminStatus,
  getUsersStats 
} from '../../services/adminService';
import { AppUser } from '../../types';
import { useToast } from '../Toast';
import { useAuth } from '../../contexts/AuthContext';
import {
  Users,
  Search,
  Crown,
  Shield,
  ShieldOff,
  Edit3,
  Loader2,
  RefreshCw,
  Mail,
  Calendar,
  Coins,
  UserCheck,
  UserX,
  X,
  Check,
  AlertTriangle
} from 'lucide-react';

const UserManagementTab: React.FC = () => {
  const { showToast } = useToast();
  const { appUser: currentAdmin } = useAuth();
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [stats, setStats] = useState({
    totalUsers: 0,
    subscribedUsers: 0,
    adminUsers: 0,
    totalCredits: 0
  });

  // Edit Credits Modal State
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<AppUser | null>(null);
  const [newCredits, setNewCredits] = useState(0);
  const [editLoading, setEditLoading] = useState(false);

  // Toggle Admin Confirmation Modal
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminToggleUser, setAdminToggleUser] = useState<AppUser | null>(null);
  const [adminToggleLoading, setAdminToggleLoading] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const [usersData, statsData] = await Promise.all([
        searchQuery ? searchUsers(searchQuery) : getAllUsers(),
        getUsersStats()
      ]);
      setUsers(usersData);
      setStats(statsData);
    } catch (error) {
      console.error('Error fetching users:', error);
      showToast('حدث خطأ في جلب المستخدمين', 'error');
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers();
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleEditCredits = (user: AppUser) => {
    setSelectedUser(user);
    setNewCredits(user.credits);
    setShowEditModal(true);
  };

  const confirmEditCredits = async () => {
    if (!selectedUser) return;
    
    setEditLoading(true);
    try {
      await setUserCredits(selectedUser.uid, newCredits);
      showToast(`تم تحديث نقاط ${selectedUser.displayName} إلى ${newCredits}`, 'success');
      setShowEditModal(false);
      fetchUsers();
    } catch (error) {
      console.error('Error updating credits:', error);
      showToast('حدث خطأ في تحديث النقاط', 'error');
    }
    setEditLoading(false);
  };

  const handleToggleAdmin = (user: AppUser) => {
    // Prevent admin from removing their own admin status
    if (user.uid === currentAdmin?.uid) {
      showToast('لا يمكنك إزالة صلاحية الأدمن من نفسك', 'error');
      return;
    }
    setAdminToggleUser(user);
    setShowAdminModal(true);
  };

  const confirmToggleAdmin = async () => {
    if (!adminToggleUser) return;
    
    setAdminToggleLoading(true);
    try {
      const newStatus = await toggleAdminStatus(adminToggleUser.uid);
      showToast(
        newStatus 
          ? `تم ترقية ${adminToggleUser.displayName} إلى أدمن` 
          : `تم إزالة صلاحية الأدمن من ${adminToggleUser.displayName}`,
        'success'
      );
      setShowAdminModal(false);
      fetchUsers();
    } catch (error) {
      console.error('Error toggling admin status:', error);
      showToast('حدث خطأ في تغيير صلاحية الأدمن', 'error');
    }
    setAdminToggleLoading(false);
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(date);
  };

  const accountTypeLabels = {
    free: 'مجاني',
    monthly: 'شهري',
    quarterly: 'ربع سنوي'
  };

  const accountTypeColors = {
    free: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
    monthly: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    quarterly: 'bg-purple-500/10 text-purple-400 border-purple-500/20'
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50">
          <div className="flex items-center justify-between mb-2">
            <Users className="w-5 h-5 text-blue-400" />
            <span className="text-2xl font-black text-white">{stats.totalUsers}</span>
          </div>
          <p className="text-slate-400 text-sm">إجمالي المستخدمين</p>
        </div>
        
        <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50">
          <div className="flex items-center justify-between mb-2">
            <Crown className="w-5 h-5 text-amber-400" />
            <span className="text-2xl font-black text-white">{stats.subscribedUsers}</span>
          </div>
          <p className="text-slate-400 text-sm">المشتركين</p>
        </div>
        
        <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50">
          <div className="flex items-center justify-between mb-2">
            <Shield className="w-5 h-5 text-purple-400" />
            <span className="text-2xl font-black text-white">{stats.adminUsers}</span>
          </div>
          <p className="text-slate-400 text-sm">المسؤولين</p>
        </div>
        
        <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50">
          <div className="flex items-center justify-between mb-2">
            <Coins className="w-5 h-5 text-emerald-400" />
            <span className="text-2xl font-black text-white">{stats.totalCredits}</span>
          </div>
          <p className="text-slate-400 text-sm">إجمالي النقاط</p>
        </div>
      </div>

      {/* Search & Refresh */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث بالاسم أو الإيميل..."
            className="w-full bg-slate-800 border border-slate-700 rounded-xl pr-10 pl-4 py-3 text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>
        <button
          onClick={fetchUsers}
          disabled={loading}
          className="flex items-center justify-center gap-2 px-4 py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-xl transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>تحديث</span>
        </button>
      </div>

      {/* Users Table */}
      <div className="bg-slate-900/50 rounded-2xl border border-slate-800 overflow-hidden">
        {loading ? (
          <div className="p-12 flex items-center justify-center">
            <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
          </div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-500">لا يوجد مستخدمين</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-800/50">
                <tr>
                  <th className="text-right text-slate-400 font-medium px-4 py-3 text-sm">المستخدم</th>
                  <th className="text-right text-slate-400 font-medium px-4 py-3 text-sm">نوع الحساب</th>
                  <th className="text-right text-slate-400 font-medium px-4 py-3 text-sm">النقاط</th>
                  <th className="text-right text-slate-400 font-medium px-4 py-3 text-sm">تاريخ التسجيل</th>
                  <th className="text-center text-slate-400 font-medium px-4 py-3 text-sm">الصلاحيات</th>
                  <th className="text-center text-slate-400 font-medium px-4 py-3 text-sm">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {users.map((user) => (
                  <tr key={user.uid} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {user.photoURL ? (
                          <img 
                            src={user.photoURL} 
                            alt={user.displayName}
                            className="w-10 h-10 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center">
                            <Users className="w-5 h-5 text-slate-400" />
                          </div>
                        )}
                        <div>
                          <p className="text-white font-medium">{user.displayName}</p>
                          <p className="text-slate-500 text-xs flex items-center gap-1">
                            <Mail className="w-3 h-3" />
                            {user.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium border ${accountTypeColors[user.accountType]}`}>
                        {accountTypeLabels[user.accountType]}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-amber-400 font-bold">{user.credits}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-slate-400 text-sm flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {formatDate(user.createdAt)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {user.isAdmin ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-purple-500/10 text-purple-400 rounded-full text-xs border border-purple-500/20">
                          <Shield className="w-3 h-3" />
                          أدمن
                        </span>
                      ) : (
                        <span className="text-slate-500 text-xs">مستخدم</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleEditCredits(user)}
                          className="p-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded-lg transition-colors"
                          title="تعديل النقاط"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleToggleAdmin(user)}
                          className={`p-2 rounded-lg transition-colors ${
                            user.isAdmin 
                              ? 'bg-red-500/10 hover:bg-red-500/20 text-red-400'
                              : 'bg-purple-500/10 hover:bg-purple-500/20 text-purple-400'
                          }`}
                          title={user.isAdmin ? 'إزالة صلاحية الأدمن' : 'ترقية لأدمن'}
                        >
                          {user.isAdmin ? <ShieldOff className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Credits Modal */}
      {showEditModal && selectedUser && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 rounded-2xl border border-slate-700 p-6 max-w-md w-full shadow-2xl animate-fade-in-up">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white">تعديل نقاط المستخدم</h3>
              <button 
                onClick={() => setShowEditModal(false)}
                className="p-2 hover:bg-slate-800 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            
            <div className="flex items-center gap-3 mb-6 p-3 bg-slate-800/50 rounded-xl">
              {selectedUser.photoURL ? (
                <img 
                  src={selectedUser.photoURL} 
                  alt={selectedUser.displayName}
                  className="w-12 h-12 rounded-full object-cover"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-slate-700 flex items-center justify-center">
                  <Users className="w-6 h-6 text-slate-400" />
                </div>
              )}
              <div>
                <p className="text-white font-bold">{selectedUser.displayName}</p>
                <p className="text-slate-500 text-sm">{selectedUser.email}</p>
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-slate-400 text-sm mb-2">النقاط الجديدة</label>
              <input
                type="number"
                value={newCredits}
                onChange={(e) => setNewCredits(Number(e.target.value))}
                className="w-full bg-slate-800 border border-slate-600 rounded-xl px-4 py-3 text-white text-lg font-bold focus:outline-none focus:border-blue-500"
                min="0"
              />
              <p className="text-xs text-slate-500 mt-2">
                النقاط الحالية: <span className="text-amber-400 font-bold">{selectedUser.credits}</span>
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={confirmEditCredits}
                disabled={editLoading}
                className="flex-1 bg-blue-600 hover:bg-blue-500 text-white py-3 rounded-xl font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {editLoading ? <Loader2 className="animate-spin" /> : <Check className="w-5 h-5" />}
                حفظ التغييرات
              </button>
              <button
                onClick={() => setShowEditModal(false)}
                disabled={editLoading}
                className="px-6 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-medium transition-colors"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toggle Admin Modal */}
      {showAdminModal && adminToggleUser && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 rounded-2xl border border-slate-700 p-6 max-w-md w-full shadow-2xl animate-fade-in-up">
            <div className="flex items-center gap-3 mb-4">
              <AlertTriangle className={`w-8 h-8 ${adminToggleUser.isAdmin ? 'text-red-400' : 'text-purple-400'}`} />
              <h3 className="text-xl font-bold text-white">
                {adminToggleUser.isAdmin ? 'إزالة صلاحية الأدمن' : 'ترقية لأدمن'}
              </h3>
            </div>
            
            <p className="text-slate-300 mb-6">
              {adminToggleUser.isAdmin 
                ? <>هل أنت متأكد من إزالة صلاحية الأدمن من <span className="text-white font-bold">{adminToggleUser.displayName}</span>؟</>
                : <>هل تريد ترقية <span className="text-white font-bold">{adminToggleUser.displayName}</span> إلى أدمن؟</>
              }
            </p>

            <div className="flex items-center gap-3">
              <button
                onClick={confirmToggleAdmin}
                disabled={adminToggleLoading}
                className={`flex-1 py-3 rounded-xl font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2 ${
                  adminToggleUser.isAdmin 
                    ? 'bg-red-600 hover:bg-red-500 text-white'
                    : 'bg-purple-600 hover:bg-purple-500 text-white'
                }`}
              >
                {adminToggleLoading ? <Loader2 className="animate-spin" /> : (
                  adminToggleUser.isAdmin ? <ShieldOff className="w-5 h-5" /> : <Shield className="w-5 h-5" />
                )}
                {adminToggleUser.isAdmin ? 'إزالة الصلاحية' : 'ترقية لأدمن'}
              </button>
              <button
                onClick={() => setShowAdminModal(false)}
                disabled={adminToggleLoading}
                className="px-6 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-medium transition-colors"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagementTab;
