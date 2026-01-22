import { 
  collection, 
  doc, 
  getDocs, 
  getDoc,
  updateDoc,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  Timestamp,
  increment,
  deleteDoc,
  writeBatch
} from 'firebase/firestore';
import { db } from '../firebase';
import { AppUser } from '../types';

const USERS_COLLECTION = 'users';

// Firestore user document data type
interface FirestoreUserData {
  email: string;
  displayName: string;
  photoURL: string;
  createdAt: Timestamp | null;
  accountType: 'free' | 'monthly' | 'quarterly';
  subscriptionExpiresAt: Timestamp | null;
  credits: number;
  totalCreditsUsed: number;
  isAdmin: boolean;
  isActive?: boolean;
}

// Convert Firestore data to AppUser type
const mapFirestoreToAppUser = (id: string, data: FirestoreUserData): AppUser => {
  return {
    uid: id,
    email: data.email || '',
    displayName: data.displayName || 'مستخدم',
    photoURL: data.photoURL || '',
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date(),
    accountType: data.accountType || 'free',
    subscriptionExpiresAt: data.subscriptionExpiresAt instanceof Timestamp 
      ? data.subscriptionExpiresAt.toDate() 
      : null,
    credits: data.credits ?? 0,
    totalCreditsUsed: data.totalCreditsUsed || 0,
    isAdmin: data.isAdmin || false,
  };
};

// Get all users (admin only)
export const getAllUsers = async (
  limitCount: number = 50
): Promise<AppUser[]> => {
  try {
    const q = query(
      collection(db, USERS_COLLECTION),
      limit(limitCount)
    );
    
    const querySnapshot = await getDocs(q);
    const users: AppUser[] = [];
    
    querySnapshot.forEach((docSnapshot) => {
      const data = docSnapshot.data() as FirestoreUserData;
      users.push(mapFirestoreToAppUser(docSnapshot.id, data));
    });
    
    // Sort by createdAt (newest first)
    users.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    
    return users;
  } catch (error) {
    console.error('Error getting all users:', error);
    throw error;
  }
};

// Search users by name or email
export const searchUsers = async (searchQuery: string): Promise<AppUser[]> => {
  try {
    // Get all users first (Firestore doesn't support full-text search)
    const allUsers = await getAllUsers(200);
    
    // Filter in memory
    const lowerQuery = searchQuery.toLowerCase();
    return allUsers.filter(user => 
      user.displayName.toLowerCase().includes(lowerQuery) ||
      user.email.toLowerCase().includes(lowerQuery)
    );
  } catch (error) {
    console.error('Error searching users:', error);
    throw error;
  }
};

// Update user credits (admin only)
export const adminUpdateUserCredits = async (
  userId: string, 
  creditsToAdd: number
): Promise<boolean> => {
  try {
    const userRef = doc(db, USERS_COLLECTION, userId);
    const userSnap = await getDoc(userRef);
    
    if (!userSnap.exists()) {
      throw new Error('User not found');
    }
    
    const currentCredits = userSnap.data().credits || 0;
    const newCredits = Math.max(0, currentCredits + creditsToAdd); // Prevent negative credits
    
    await updateDoc(userRef, {
      credits: newCredits,
    });
    
    return true;
  } catch (error) {
    console.error('Error updating user credits:', error);
    throw error;
  }
};

// Set user credits to specific value (admin only)
export const setUserCredits = async (
  userId: string, 
  credits: number
): Promise<boolean> => {
  try {
    const userRef = doc(db, USERS_COLLECTION, userId);
    
    await updateDoc(userRef, {
      credits: Math.max(0, credits),
    });
    
    return true;
  } catch (error) {
    console.error('Error setting user credits:', error);
    throw error;
  }
};

// Toggle admin status (admin only)
export const toggleAdminStatus = async (userId: string): Promise<boolean> => {
  try {
    const userRef = doc(db, USERS_COLLECTION, userId);
    const userSnap = await getDoc(userRef);
    
    if (!userSnap.exists()) {
      throw new Error('User not found');
    }
    
    const currentStatus = userSnap.data().isAdmin || false;
    
    await updateDoc(userRef, {
      isAdmin: !currentStatus,
    });
    
    return !currentStatus; // Return the new status
  } catch (error) {
    console.error('Error toggling admin status:', error);
    throw error;
  }
};

// Get user by ID (admin only)
export const getUserById = async (userId: string): Promise<AppUser | null> => {
  try {
    const userRef = doc(db, USERS_COLLECTION, userId);
    const userSnap = await getDoc(userRef);
    
    if (!userSnap.exists()) {
      return null;
    }
    
    return mapFirestoreToAppUser(userId, userSnap.data() as FirestoreUserData);
  } catch (error) {
    console.error('Error getting user by ID:', error);
    throw error;
  }
};

// Get users statistics
export const getUsersStats = async (): Promise<{
  totalUsers: number;
  subscribedUsers: number;
  adminUsers: number;
  totalCredits: number;
}> => {
  try {
    const allUsers = await getAllUsers(1000);
    
    return {
      totalUsers: allUsers.length,
      subscribedUsers: allUsers.filter(u => u.accountType !== 'free').length,
      adminUsers: allUsers.filter(u => u.isAdmin).length,
      totalCredits: allUsers.reduce((sum, u) => sum + u.credits, 0),
    };
  } catch (error) {
    console.error('Error getting users stats:', error);
    throw error;
  }
};

// Reset entire database (delete all data except current admin)
export const resetDatabase = async (currentAdminId: string): Promise<{ success: boolean; message: string }> => {
  try {
    const batch = writeBatch(db);
    let operationCount = 0;
    const MAX_BATCH_SIZE = 450;

    // 1. Delete Users (except admin)
    const usersSnapshot = await getDocs(collection(db, USERS_COLLECTION));
    for (const doc of usersSnapshot.docs) {
      if (doc.id !== currentAdminId) {
        batch.delete(doc.ref);
        operationCount++;
      }
    }

    // 2. Delete Notifications
    const notificationsSnapshot = await getDocs(collection(db, 'notifications'));
    for (const doc of notificationsSnapshot.docs) {
      batch.delete(doc.ref);
      operationCount++;
    }

    // 3. Delete Usage History
    const usageSnapshot = await getDocs(collection(db, 'usageHistory'));
    for (const doc of usageSnapshot.docs) {
      batch.delete(doc.ref);
      operationCount++;
    }

    // 4. Delete Payment Requests
    const paymentsSnapshot = await getDocs(collection(db, 'paymentRequests'));
    for (const doc of paymentsSnapshot.docs) {
      batch.delete(doc.ref);
      operationCount++;
    }

    if (operationCount > 0) {
      await batch.commit();
    }

    return { success: true, message: 'All data has been reset successfully.' };
  } catch (error: any) {
    console.error('Error resetting database:', error);
    return { success: false, message: error.message };
  }
};
