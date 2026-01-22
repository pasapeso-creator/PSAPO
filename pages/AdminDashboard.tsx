import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { resetDatabase } from '../services/adminService';
import { 
  getAllPaymentRequests, 
  approvePaymentRequest, 
  rejectPaymentRequest,
  deletePaymentRequest 
} from '../services/paymentService'; // Wait, resetDatabase is in adminService! Warning: Import source check.
// Actually, check import source.
// Lines 4-8 import from '../services/paymentService'.
// resetDatabase is in '../services/adminService'.
// I need to check where adminService imports are.
// AdminDashboard.tsx doesn't seem to import adminService?
// Let's check imports.

import { PaymentRequest } from '../types';
import { 
  Shield, 
  Users, 
  Clock, 
  CheckCircle, 
  XCircle, 
  DollarSign,
  Filter,
  Loader2,
  RefreshCw,
  Phone,
  Mail,
  Calendar,
  Trash2,
  AlertTriangle,
  CreditCard,
  Bell
} from 'lucide-react';
import { useToast } from '../components/Toast';
import UserManagementTab from '../components/admin/UserManagementTab';
import NotificationsTab from '../components/admin/NotificationsTab';

type AdminTab = 'payments' | 'users' | 'notifications';

const AdminDashboard: React.FC = () => {
  const { appUser } = useAuth();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<AdminTab>('payments');
  
  // Payment Requests State
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<PaymentRequest | null>(null);
  const [customCredits, setCustomCredits] = useState<number>(0);
  const [approveLoading, setApproveLoading] = useState(false);
  
  // Delete Modal State
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [requestToDelete, setRequestToDelete] = useState<PaymentRequest | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Reset Database State
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [resetConfirmation, setResetConfirmation] = useState('');

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const statusFilter = filter === 'all' ? undefined : filter;
      const data = await getAllPaymentRequests(statusFilter as any);
      setRequests(data);
    } catch (error) {
      console.error('Error fetching requests:', error);
      showToast('حدث خطأ في جلب الطلبات', 'error');
    }
    setLoading(false);
  };

  useEffect(() => {
    if (activeTab === 'payments') {
      fetchRequests();
    }
  }, [filter, activeTab]);

  const handleApproveClick = (request: PaymentRequest) => {
    setSelectedRequest(request);
    setProcessingId(request.id!);
    setCustomCredits(request.plan === 'monthly' ? 100 : 300);
    setShowApproveModal(true);
  };

  const confirmApprove = async () => {
    if (!appUser || !processingId) return;
    
    setApproveLoading(true);
    try {
      await approvePaymentRequest(processingId, appUser.uid, customCredits);
      showToast(`تم قبول الطلب وإضافة ${customCredits} نقطة بنجاح! ✅`, 'success');
      setShowApproveModal(false);
      setProcessingId(null);
      setSelectedRequest(null);
      fetchRequests();
    } catch (error) {
      console.error('Error approving:', error);
      showToast('حدث خطأ في قبول الطلب', 'error');
    } finally {
      setApproveLoading(false);
    }
  };

  const handleDeleteClick = (request: PaymentRequest) => {
    setRequestToDelete(request);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!requestToDelete) return;
    
    setDeleteLoading(true);
    try {
      await deletePaymentRequest(requestToDelete.id!);
      showToast('تم حذف الطلب بنجاح', 'success');
      setShowDeleteModal(false);
      setRequestToDelete(null);
      fetchRequests();
    } catch (error) {
      console.error('Error deleting:', error);
      showToast('حدث خطأ في حذف الطلب', 'error');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleReject = async (requestId: string) => {
    if (!appUser) return;
    setProcessingId(requestId);
    try {
      await rejectPaymentRequest(requestId, appUser.uid);
      showToast('تم رفض الطلب', 'info');
      fetchRequests();
    } catch (error) {
      console.error('Error rejecting:', error);
      showToast('حدث خطأ في رفض الطلب', 'error');
    }
    setProcessingId(null);
  };

  const handleResetDatabase = async () => {
    if (resetConfirmation !== 'حذف' || !appUser) return;
    
    setResetLoading(true);
    try {
      // Need to import resetDatabase from adminService
      // I will handle imports in a separate/first chunk correctly.
      // Assuming I fix imports.
      const result = await resetDatabase(appUser.uid);
      if (result.success) {
        showToast('تم تصفير النظام بنجاح', 'success');
        setShowResetModal(false);
        fetchRequests(); // Refresh
      } else {
        showToast('حدث خطأ: ' + result.message, 'error');
      }
    } catch (error) {
      console.error('Error resetting DB:', error);
      showToast('حدث خطأ غير متوقع', 'error');
    } finally {
      setResetLoading(false);
      setResetConfirmation('');
    }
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

  const stats = {
    pending: requests.filter(r => r.status === 'pending').length,
    approved: requests.filter(r => r.status === 'approved').length,
    totalRevenue: requests
      .filter(r => r.status === 'approved')
      .reduce((sum, r) => sum + r.amount, 0),
  };

  const statusColors = {
    pending: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
    approved: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    rejected: 'bg-red-500/10 text-red-400 border-red-500/20',
  };

  const statusLabels = {
    pending: 'معلق',
    approved: 'مقبول',
    rejected: 'مرفوض',
  };

  const tabs = [
    { id: 'payments' as AdminTab, label: 'طلبات الدفع', icon: <CreditCard className="w-5 h-5" /> },
    { id: 'users' as AdminTab, label: 'المستخدمين', icon: <Users className="w-5 h-5" /> },
    { id: 'notifications' as AdminTab, label: 'الإشعارات', icon: <Bell className="w-5 h-5" /> },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-gradient-to-br from-purple-500 to-blue-500 rounded-2xl shadow-lg shadow-purple-500/20">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-white">لوحة تحكم الأدمن</h1>
            <p className="text-slate-400">إدارة شاملة للموقع والمستخدمين</p>
          </div>
        </div>
        
        <button
          onClick={() => setShowResetModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-xl border border-red-500/20 transition-all font-bold"
        >
          <Trash2 className="w-5 h-5" />
          تصفير النظام!!
        </button>
      </div>

      {/* Tabs Navigation */}
      <div className="flex flex-wrap gap-2 mb-6 p-1 bg-slate-900/50 rounded-xl border border-slate-800">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium transition-all flex-1 min-w-[120px] justify-center ${
              activeTab === tab.id
                ? 'bg-blue-600 text-white shadow-lg'
                : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
          >
            {tab.icon}
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'payments' && (
        <>
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-yellow-500/10 rounded-xl">
                  <Clock className="w-6 h-6 text-yellow-400" />
                </div>
                <span className="text-3xl font-black text-white">{stats.pending}</span>
              </div>
              <h3 className="text-slate-400 font-medium">طلبات معلقة</h3>
            </div>

            <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-emerald-500/10 rounded-xl">
                  <Users className="w-6 h-6 text-emerald-400" />
                </div>
                <span className="text-3xl font-black text-white">{stats.approved}</span>
              </div>
              <h3 className="text-slate-400 font-medium">اشتراكات مفعلة</h3>
            </div>

            <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-blue-500/10 rounded-xl">
                  <DollarSign className="w-6 h-6 text-blue-400" />
                </div>
                <span className="text-3xl font-black text-white">{stats.totalRevenue}</span>
              </div>
              <h3 className="text-slate-400 font-medium">إجمالي الإيرادات (ج.م)</h3>
            </div>
          </div>

          {/* Filter Tabs & Refresh */}
          <div className="flex items-center justify-between gap-2 mb-6">
            <div className="flex items-center gap-2 overflow-x-auto pb-2">
              <Filter className="w-5 h-5 text-slate-400 flex-shrink-0" />
              {(['all', 'pending', 'approved', 'rejected'] as const).map((status) => (
                <button
                  key={status}
                  onClick={() => setFilter(status)}
                  className={`px-4 py-2 rounded-xl font-medium transition-colors whitespace-nowrap ${
                    filter === status
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                  }`}
                >
                  {status === 'all' ? 'الكل' : statusLabels[status]}
                </button>
              ))}
            </div>
            <button
              onClick={fetchRequests}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {/* Requests Table */}
          <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
            {loading ? (
              <div className="p-12 flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
              </div>
            ) : requests.length === 0 ? (
              <div className="p-12 text-center">
                <Clock className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                <p className="text-slate-500">لا توجد طلبات {filter !== 'all' ? statusLabels[filter as keyof typeof statusLabels] : ''}</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-800/50">
                    <tr>
                      <th className="text-right text-slate-400 font-medium px-6 py-4">المستخدم</th>
                      <th className="text-right text-slate-400 font-medium px-6 py-4">الهاتف</th>
                      <th className="text-right text-slate-400 font-medium px-6 py-4">الباقة</th>
                      <th className="text-right text-slate-400 font-medium px-6 py-4">المبلغ</th>
                      <th className="text-right text-slate-400 font-medium px-6 py-4">التاريخ</th>
                      <th className="text-right text-slate-400 font-medium px-6 py-4">الحالة</th>
                      <th className="text-center text-slate-400 font-medium px-6 py-4">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {requests.map((request) => (
                      <tr key={request.id} className="hover:bg-slate-800/30 transition-colors">
                        <td className="px-6 py-4">
                          <div>
                            <p className="text-white font-medium">{request.userName}</p>
                            <p className="text-slate-500 text-sm flex items-center gap-1">
                              <Mail className="w-3 h-3" />
                              {request.userEmail}
                            </p>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-slate-300 flex items-center gap-2">
                            <Phone className="w-4 h-4 text-slate-500" />
                            {request.phone}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                            request.plan === 'quarterly' 
                              ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                              : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                          }`}>
                            {request.plan === 'monthly' ? 'شهري' : 'ربع سنوي'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-white font-bold">{request.amount} ج.م</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-slate-400 flex items-center gap-2">
                            <Calendar className="w-4 h-4" />
                            {formatDate(request.createdAt)}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 rounded-full text-sm font-medium border ${statusColors[request.status]}`}>
                            {statusLabels[request.status]}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center gap-2">
                            {request.status === 'pending' && (
                              <>
                                <button
                                  onClick={() => handleApproveClick(request)}
                                  disabled={processingId === request.id}
                                  className="p-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 rounded-lg transition-colors disabled:opacity-50"
                                  title="قبول"
                                >
                                   <CheckCircle className="w-5 h-5" />
                                </button>
                                <button
                                  onClick={() => handleReject(request.id!)}
                                  disabled={processingId === request.id}
                                  className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors disabled:opacity-50"
                                  title="رفض"
                                >
                                  <XCircle className="w-5 h-5" />
                                </button>
                              </>
                            )}
                            <button
                              onClick={() => handleDeleteClick(request)}
                              className="p-2 bg-slate-700/50 hover:bg-red-500/20 text-slate-400 hover:text-red-400 rounded-lg transition-colors"
                              title="حذف الطلب"
                            >
                              <Trash2 className="w-4 h-4" />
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
        </>
      )}

      {activeTab === 'users' && <UserManagementTab />}
      {activeTab === 'notifications' && <NotificationsTab />}

      {/* Approval Modal */}
      {processingId && showApproveModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 rounded-2xl border border-slate-700 p-6 max-w-md w-full shadow-2xl animate-fade-in-up">
            <h3 className="text-xl font-bold text-white mb-4">تأكيد قبول الاشتراك</h3>
            
            <p className="text-slate-300 mb-6">
              أنت على وشك تفعيل اشتراك المستخدم <span className="text-white font-bold">{selectedRequest?.userName}</span>.
              <br/>
              الباقة المختارة: <span className="text-blue-400 font-bold">{selectedRequest?.plan === 'monthly' ? 'شهرية' : 'ربع سنوية'}</span>
            </p>

            <div className="mb-6">
              <label className="block text-slate-400 text-sm mb-2">النقاط المراد إضافتها (اختياري)</label>
              <div className="flex items-center gap-2">
                 <input 
                   type="number" 
                   value={customCredits}
                   onChange={(e) => setCustomCredits(Number(e.target.value))}
                   className="w-full bg-slate-800 border border-slate-600 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500"
                   placeholder={selectedRequest?.plan === 'monthly' ? 'الافتراضي: 100' : 'الافتراضي: 300'}
                 />
                 <span className="text-slate-500 text-sm whitespace-nowrap">نقطة</span>
              </div>
              <p className="text-xs text-slate-500 mt-2">
                اتركها كما هي لاستخدام القيمة الافتراضية ({selectedRequest?.plan === 'monthly' ? '100' : '300'} نقطة)
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button 
                onClick={confirmApprove}
                disabled={approveLoading}
                className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white py-3 rounded-xl font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {approveLoading ? <Loader2 className="animate-spin" /> : <CheckCircle />}
                تأكيد القبول
              </button>
              <button 
                onClick={() => {
                  setShowApproveModal(false);
                  setProcessingId(null);
                  setSelectedRequest(null);
                }}
                disabled={approveLoading}
                className="px-6 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-medium transition-colors"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && requestToDelete && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 rounded-2xl border border-slate-700 p-6 max-w-md w-full shadow-2xl animate-fade-in-up">
            <div className="flex items-center gap-3 mb-4 text-red-400">
              <AlertTriangle className="w-8 h-8" />
              <h3 className="text-xl font-bold text-white">تأكيد حذف الطلب</h3>
            </div>
            
            <p className="text-slate-300 mb-6">
              هل أنت متأكد من حذف طلب المستخدم <span className="text-white font-bold">{requestToDelete.userName}</span>؟
              <br/>
              <span className="text-sm text-slate-500">لا يمكن التراجع عن هذا الإجراء.</span>
            </p>

            <div className="flex items-center gap-3">
              <button 
                onClick={confirmDelete}
                disabled={deleteLoading}
                className="flex-1 bg-red-600 hover:bg-red-500 text-white py-3 rounded-xl font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {deleteLoading ? <Loader2 className="animate-spin" /> : <Trash2 className="w-5 h-5" />}
                حذف نهائي
              </button>
              <button 
                onClick={() => {
                  setShowDeleteModal(false);
                  setRequestToDelete(null);
                }}
                disabled={deleteLoading}
                className="px-6 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-medium transition-colors"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Database Modal */}
      {showResetModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 rounded-2xl border border-red-500/50 p-6 max-w-md w-full shadow-2xl animate-fade-in-up">
            <div className="flex items-center gap-3 mb-4 text-red-500">
              <AlertTriangle className="w-10 h-10" />
              <h3 className="text-2xl font-black text-white">منطقة الخطر!</h3>
            </div>
            
            <div className="bg-red-500/10 p-4 rounded-xl border border-red-500/20 mb-6">
              <p className="text-red-200 font-bold mb-2">تحذير: هذا الإجراء سيقوم بحذف:</p>
              <ul className="list-disc list-inside text-red-300/80 space-y-1 text-sm">
                <li>جميع حسابات المستخدمين (ما عدا حسابك)</li>
                <li>جميع طلبات الدفع</li>
                <li>جميع الإشعارات</li>
                <li>جميع سجلات الاستخدام</li>
              </ul>
              <p className="mt-4 text-white font-bold text-center">لا يمكن استرجاع البيانات المحذوفة!</p>
            </div>

            <div className="mb-6">
              <label className="block text-slate-400 text-sm mb-2">للتأكيد، اكتب كلمة "<span className="text-red-500 font-bold">حذف</span>" بالأسفل:</label>
              <input 
                type="text" 
                value={resetConfirmation}
                onChange={(e) => setResetConfirmation(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-red-500 text-center font-bold"
                placeholder="حذف"
              />
            </div>

            <div className="flex items-center gap-3">
              <button 
                onClick={handleResetDatabase}
                disabled={resetLoading || resetConfirmation !== 'حذف'}
                className="flex-1 bg-red-600 hover:bg-red-500 text-white py-3 rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {resetLoading ? <Loader2 className="animate-spin" /> : <Trash2 className="w-5 h-5" />}
                تأكيد التصفير
              </button>
              <button 
                onClick={() => {
                  setShowResetModal(false);
                  setResetConfirmation('');
                }}
                disabled={resetLoading}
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

export default AdminDashboard;
