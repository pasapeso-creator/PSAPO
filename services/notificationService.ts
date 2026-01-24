import { supabase } from '../src/supabase';
import { AppNotification } from '../types';

// Create a new notification
export const createNotification = async (
  userId: string,
  type: string,
  title: string,
  message: string,
  isAdminMessage: boolean = false,
  isBroadcast: boolean = false
): Promise<string> => {
  try {
    const { data, error } = await supabase
      .from('notifications')
      .insert({
        user_id: userId,
        type,
        title,
        message,
        read: false,
        is_admin_message: isAdminMessage,
        is_broadcast: isBroadcast
      })
      .select('id')
      .single();
    
    if (error) throw error;
    
    return data.id;
  } catch (error) {
    console.error('Error creating notification:', error);
    throw error; // Or handle silently depending on requirement
  }
};

// Get user's notifications
export const getUserNotifications = async (
  userId: string,
  limitCount: number = 20
): Promise<AppNotification[]> => {
  try {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limitCount);

    if (error) throw error;
    
    return data.map((n: any) => ({
      id: n.id,
      userId: n.user_id,
      type: n.type as any,
      title: n.title,
      message: n.message,
      read: n.read,
      createdAt: new Date(n.created_at),
    }));
  } catch (error) {
    console.error('Error getting notifications:', error);
    return [];
  }
};

// Get unread notifications count
export const getUnreadNotificationsCount = async (userId: string): Promise<number> => {
  try {
    const { count, error } = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('read', false);

    if (error) throw error;
    return count || 0;
  } catch (error) {
    console.error('Error getting unread count:', error);
    return 0;
  }
};

// Mark notification as read
export const markNotificationAsRead = async (notificationId: string): Promise<void> => {
  try {
    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', notificationId);
      
    if (error) throw error;
  } catch (error) {
    console.error('Error marking notification as read:', error);
    throw error;
  }
};

// Mark all notifications as read
export const markAllNotificationsAsRead = async (userId: string): Promise<void> => {
  try {
    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('user_id', userId)
      .eq('read', false);
      
    if (error) throw error;
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    throw error;
  }
};

// Subscribe to notifications (real-time updates)
export const subscribeToNotifications = (
  userId: string,
  callback: (notifications: AppNotification[]) => void
): { unsubscribe: () => void } => {
  const subscription = supabase
    .channel('public:notifications')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`
      },
      async (_payload) => {
        // Refresh notifications on any change
        const notifications = await getUserNotifications(userId);
        callback(notifications);
      }
    )
    .subscribe();
    
    // Initial fetch
    getUserNotifications(userId).then(callback);

  return {
    unsubscribe: () => {
      supabase.removeChannel(subscription);
    }
  };
};

// Create subscription approved notification
export const notifySubscriptionApproved = async (
  userId: string,
  plan: 'monthly' | 'quarterly',
  credits: number
): Promise<void> => {
  const planName = plan === 'monthly' ? 'الشهرية' : 'الربع سنوية';
  await createNotification(
    userId,
    'subscription_approved',
    '🎉 تم تفعيل اشتراكك!',
    `مبروك! تم تفعيل الباقة ${planName} وإضافة ${credits} نقطة لرصيدك. استمتع بالخدمات المميزة!`
  );
};

// Create subscription rejected notification
export const notifySubscriptionRejected = async (userId: string): Promise<void> => {
  await createNotification(
    userId,
    'subscription_rejected',
    '❌ تم رفض طلب الاشتراك',
    'للأسف، تم رفض طلب اشتراكك. يرجى التأكد من إتمام عملية التحويل بشكل صحيح والمحاولة مرة أخرى.'
  );
};

// Create generation complete notification
export const notifyGenerationComplete = async (
  userId: string,
  actionType: 'assignment' | 'report' | 'presentation' | 'quiz' | 'sheet'
): Promise<void> => {
  const actionNames: Record<string, string> = {
    assignment: 'الواجب',
    report: 'التقرير',
    presentation: 'العرض التقديمي',
    quiz: 'الكويز',
    sheet: 'الشيت',
  };
  
  await createNotification(
    userId,
    'generation_complete',
    '✅ تم توليد المحتوى بنجاح!',
    `تم الانتهاء من توليد ${actionNames[actionType]} بنجاح. يمكنك الآن تحميله أو مشاركته.`
  );
};

// ==================== ADMIN FUNCTIONS ====================

// Send custom notification to a specific user (admin only)
export const sendAdminNotification = async (
  userId: string,
  title: string,
  message: string
): Promise<string> => {
  return createNotification(userId, 'admin_message', title, message, true, false);
};

// Send broadcast notification to all users (admin only)
export const broadcastNotification = async (
  title: string,
  message: string,
  userIds: string[] // List of user IDs to send to
): Promise<number> => {
  try {
      // Supabase supports bulk insert
      const notifications = userIds.map(userId => ({
        user_id: userId,
        type: 'admin_broadcast',
        title,
        message,
        read: false,
        is_admin_message: true,
        is_broadcast: true
      }));

      // Insert in chunks if too large (Supabase limit is usually high but good practice)
      const { error } = await supabase
        .from('notifications')
        .insert(notifications);

      if (error) throw error;
      return userIds.length;
  } catch (error) {
    console.error('Error broadcasting notification:', error);
    throw error;
  }
};

// Get all notifications sent by admin (for admin view)
export const getAdminSentNotifications = async (
  limitCount: number = 50
): Promise<AppNotification[]> => {
  try {
     const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('is_admin_message', true)
      .order('created_at', { ascending: false })
      .limit(limitCount);

    if (error) throw error;
    
    return data.map((n: any) => ({
      id: n.id,
      userId: n.user_id,
      type: n.type as any,
      title: n.title,
      message: n.message,
      read: n.read,
      createdAt: new Date(n.created_at),
    }));
  } catch (error) {
    console.error('Error getting admin notifications:', error);
    return [];
  }
};
