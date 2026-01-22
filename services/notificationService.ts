import { 
  collection, 
  doc,
  addDoc, 
  getDocs, 
  updateDoc,
  query, 
  where, 
  orderBy,
  serverTimestamp,
  Timestamp,
  onSnapshot,
  Unsubscribe
} from 'firebase/firestore';
import { db } from '../firebase';
import { AppNotification } from '../types';

const COLLECTION_NAME = 'notifications';

// Firestore document data type
interface FirestoreNotificationData {
  userId: string;
  type: 'subscription_approved' | 'subscription_rejected' | 'generation_complete' | 'credits_low';
  title: string;
  message: string;
  read: boolean;
  createdAt: Timestamp | null;
}

// Create a new notification
export const createNotification = async (
  userId: string,
  type: AppNotification['type'],
  title: string,
  message: string
): Promise<string> => {
  try {
    const docRef = await addDoc(collection(db, COLLECTION_NAME), {
      userId,
      type,
      title,
      message,
      read: false,
      createdAt: serverTimestamp(),
    });
    
    return docRef.id;
  } catch (error) {
    console.error('Error creating notification:', error);
    throw error;
  }
};

// Get user's notifications
export const getUserNotifications = async (
  userId: string,
  limitCount: number = 20
): Promise<AppNotification[]> => {
  try {
    const q = query(
      collection(db, COLLECTION_NAME),
      where('userId', '==', userId)
    );
    
    const querySnapshot = await getDocs(q);
    const notifications: AppNotification[] = [];
    
    querySnapshot.forEach((docSnapshot) => {
      const data = docSnapshot.data() as FirestoreNotificationData;
      notifications.push({
        id: docSnapshot.id,
        userId: data.userId,
        type: data.type,
        title: data.title,
        message: data.message,
        read: data.read,
        createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date(),
      });
    });
    
    // Sort by createdAt in memory (newest first) and limit
    notifications.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    
    return notifications.slice(0, limitCount);
  } catch (error) {
    console.error('Error getting notifications:', error);
    return [];
  }
};

// Get unread notifications count
export const getUnreadNotificationsCount = async (userId: string): Promise<number> => {
  try {
    const q = query(
      collection(db, COLLECTION_NAME),
      where('userId', '==', userId),
      where('read', '==', false)
    );
    
    const querySnapshot = await getDocs(q);
    return querySnapshot.size;
  } catch (error) {
    console.error('Error getting unread count:', error);
    return 0;
  }
};

// Mark notification as read
export const markNotificationAsRead = async (notificationId: string): Promise<void> => {
  try {
    const notificationRef = doc(db, COLLECTION_NAME, notificationId);
    await updateDoc(notificationRef, {
      read: true,
    });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    throw error;
  }
};

// Mark all notifications as read
export const markAllNotificationsAsRead = async (userId: string): Promise<void> => {
  try {
    const q = query(
      collection(db, COLLECTION_NAME),
      where('userId', '==', userId),
      where('read', '==', false)
    );
    
    const querySnapshot = await getDocs(q);
    const updatePromises = querySnapshot.docs.map((docSnapshot) => 
      updateDoc(doc(db, COLLECTION_NAME, docSnapshot.id), { read: true })
    );
    
    await Promise.all(updatePromises);
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    throw error;
  }
};

// Subscribe to notifications (real-time updates)
export const subscribeToNotifications = (
  userId: string,
  callback: (notifications: AppNotification[]) => void
): Unsubscribe => {
  const q = query(
    collection(db, COLLECTION_NAME),
    where('userId', '==', userId)
  );
  
  return onSnapshot(q, (querySnapshot) => {
    const notifications: AppNotification[] = [];
    
    querySnapshot.forEach((docSnapshot) => {
      const data = docSnapshot.data() as FirestoreNotificationData;
      notifications.push({
        id: docSnapshot.id,
        userId: data.userId,
        type: data.type,
        title: data.title,
        message: data.message,
        read: data.read,
        createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date(),
      });
    });
    
    // Sort by createdAt (newest first)
    notifications.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    
    callback(notifications);
  });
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
  try {
    const docRef = await addDoc(collection(db, COLLECTION_NAME), {
      userId,
      type: 'admin_message',
      title,
      message,
      read: false,
      createdAt: serverTimestamp(),
      isAdminMessage: true,
    });
    
    return docRef.id;
  } catch (error) {
    console.error('Error sending admin notification:', error);
    throw error;
  }
};

// Send broadcast notification to all users (admin only)
export const broadcastNotification = async (
  title: string,
  message: string,
  userIds: string[]
): Promise<number> => {
  try {
    let successCount = 0;
    
    // Send to each user
    const promises = userIds.map(async (userId) => {
      try {
        await addDoc(collection(db, COLLECTION_NAME), {
          userId,
          type: 'admin_broadcast',
          title,
          message,
          read: false,
          createdAt: serverTimestamp(),
          isAdminMessage: true,
          isBroadcast: true,
        });
        successCount++;
      } catch (err) {
        console.error(`Error sending to user ${userId}:`, err);
      }
    });
    
    await Promise.all(promises);
    return successCount;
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
    const q = query(
      collection(db, COLLECTION_NAME),
      where('isAdminMessage', '==', true)
    );
    
    const querySnapshot = await getDocs(q);
    const notifications: AppNotification[] = [];
    
    querySnapshot.forEach((docSnapshot) => {
      const data = docSnapshot.data() as FirestoreNotificationData & { isAdminMessage?: boolean; isBroadcast?: boolean };
      notifications.push({
        id: docSnapshot.id,
        userId: data.userId,
        type: data.type as AppNotification['type'],
        title: data.title,
        message: data.message,
        read: data.read,
        createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date(),
      });
    });
    
    // Sort by createdAt (newest first) and limit
    notifications.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    
    return notifications.slice(0, limitCount);
  } catch (error) {
    console.error('Error getting admin notifications:', error);
    return [];
  }
};
