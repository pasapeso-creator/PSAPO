import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Loader2, ShieldX } from 'lucide-react';

interface AdminRouteProps {
  children: React.ReactNode;
}

const AdminRoute: React.FC<AdminRouteProps> = ({ children }) => {
  const { user, appUser, loading, isAdmin } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!isAdmin) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
        <div className="bg-red-500/10 p-6 rounded-full mb-6 border border-red-500/20">
          <ShieldX className="w-16 h-16 text-red-400" />
        </div>
        <h1 className="text-2xl font-bold text-white mb-3">غير مصرح لك</h1>
        <p className="text-slate-400 max-w-md">
          هذه الصفحة متاحة للمسؤولين فقط. إذا كنت تعتقد أن هذا خطأ، تواصل مع الدعم الفني.
        </p>
      </div>
    );
  }

  return <>{children}</>;
};

export default AdminRoute;
