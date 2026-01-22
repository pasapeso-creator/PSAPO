import { 
  collection, 
  doc, 
  addDoc, 
  getDocs, 
  getDoc,
  updateDoc, 
  deleteDoc,
  query, 
  where, 
  orderBy,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import { db } from '../firebase';
import { PaymentRequest } from '../types';
import { activateSubscription } from './userService';

const COLLECTION_NAME = 'paymentRequests';

// Firestore document data type
interface FirestorePaymentData {
  userId: string;
  userEmail: string;
  userName: string;
  phone: string;
  plan: 'monthly' | 'quarterly';
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Timestamp | null;
  reviewedAt: Timestamp | null;
  reviewedBy: string | null;
}

// Create a new payment request
export const createPaymentRequest = async (
  userId: string,
  userEmail: string,
  userName: string,
  phone: string,
  plan: 'monthly' | 'quarterly'
): Promise<string> => {
  try {
    const amount = plan === 'monthly' ? 50 : 150;
    
    const docRef = await addDoc(collection(db, COLLECTION_NAME), {
      userId,
      userEmail,
      userName,
      phone,
      plan,
      amount,
      status: 'pending',
      createdAt: serverTimestamp(),
      reviewedAt: null,
      reviewedBy: null,
    });
    
    return docRef.id;
  } catch (error) {
    console.error('Error creating payment request:', error);
    throw error;
  }
};

// Get all payment requests (for admin) - simplified query without composite index
export const getAllPaymentRequests = async (
  statusFilter?: 'pending' | 'approved' | 'rejected'
): Promise<PaymentRequest[]> => {
  try {
    // Simple query without orderBy to avoid index requirement
    let q;
    
    if (statusFilter) {
      q = query(
        collection(db, COLLECTION_NAME),
        where('status', '==', statusFilter)
      );
    } else {
      q = query(collection(db, COLLECTION_NAME));
    }
    
    const querySnapshot = await getDocs(q);
    const requests: PaymentRequest[] = [];
    
    querySnapshot.forEach((docSnapshot) => {
      const data = docSnapshot.data() as FirestorePaymentData;
      requests.push({
        id: docSnapshot.id,
        userId: data.userId,
        userEmail: data.userEmail,
        userName: data.userName,
        phone: data.phone,
        plan: data.plan,
        amount: data.amount,
        status: data.status,
        createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date(),
        reviewedAt: data.reviewedAt instanceof Timestamp ? data.reviewedAt.toDate() : null,
        reviewedBy: data.reviewedBy,
      });
    });
    
    // Sort by createdAt in memory (newest first)
    requests.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    
    return requests;
  } catch (error) {
    console.error('Error getting payment requests:', error);
    throw error;
  }
};

// Get user's payment requests - simplified query
export const getUserPaymentRequests = async (userId: string): Promise<PaymentRequest[]> => {
  try {
    const q = query(
      collection(db, COLLECTION_NAME),
      where('userId', '==', userId)
    );
    
    const querySnapshot = await getDocs(q);
    const requests: PaymentRequest[] = [];
    
    querySnapshot.forEach((docSnapshot) => {
      const data = docSnapshot.data() as FirestorePaymentData;
      requests.push({
        id: docSnapshot.id,
        userId: data.userId,
        userEmail: data.userEmail,
        userName: data.userName,
        phone: data.phone,
        plan: data.plan,
        amount: data.amount,
        status: data.status,
        createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date(),
        reviewedAt: data.reviewedAt instanceof Timestamp ? data.reviewedAt.toDate() : null,
        reviewedBy: data.reviewedBy,
      });
    });
    
    // Sort by createdAt in memory (newest first)
    requests.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    
    return requests;
  } catch (error) {
    console.error('Error getting user payment requests:', error);
    throw error;
  }
};

// Check if user has pending request
export const hasPendingRequest = async (userId: string): Promise<boolean> => {
  try {
    const q = query(
      collection(db, COLLECTION_NAME),
      where('userId', '==', userId),
      where('status', '==', 'pending')
    );
    
    const querySnapshot = await getDocs(q);
    return !querySnapshot.empty;
  } catch (error) {
    console.error('Error checking pending request:', error);
    return false;
  }
};

// Approve payment request (admin only)
export const approvePaymentRequest = async (
  requestId: string,
  adminId: string,
  customCredits?: number
): Promise<void> => {
  try {
    const requestRef = doc(db, COLLECTION_NAME, requestId);
    
    // Get the specific request document
    const requestSnap = await getDoc(requestRef);
    
    if (!requestSnap.exists()) {
      throw new Error('Request not found');
    }
    
    const requestData = requestSnap.data() as FirestorePaymentData;
    
    // Check if already approved
    if (requestData.status === 'approved') {
      throw new Error('Request already approved');
    }
    
    // Activate user subscription first - PASS customCredits if provided
    const { credits } = await activateSubscription(requestData.userId, requestData.plan, customCredits);
    
    // Update request status
    await updateDoc(requestRef, {
      status: 'approved',
      reviewedAt: serverTimestamp(),
      reviewedBy: adminId,
    });
    
    // Send notification to user
    try {
      const { notifySubscriptionApproved } = await import('./notificationService');
      await notifySubscriptionApproved(requestData.userId, requestData.plan, credits);
    } catch (notifError) {
      console.error('Error sending notification:', notifError);
      // Don't throw here - approval was successful, notification is secondary
    }
  } catch (error) {
    console.error('Error approving payment request:', error);
    throw error;
  }
};

// Reject payment request (admin only)
export const rejectPaymentRequest = async (
  requestId: string,
  adminId: string
): Promise<void> => {
  try {
    const requestRef = doc(db, COLLECTION_NAME, requestId);
    
    // Get the request to find the user
    const requestSnap = await getDoc(requestRef);
    if (!requestSnap.exists()) {
      throw new Error('Request not found');
    }
    
    const requestData = requestSnap.data() as FirestorePaymentData;
    
    await updateDoc(requestRef, {
      status: 'rejected',
      reviewedAt: serverTimestamp(),
      reviewedBy: adminId,
    });
    
    // Send notification to user
    try {
      const { notifySubscriptionRejected } = await import('./notificationService');
      await notifySubscriptionRejected(requestData.userId);
    } catch (notifError) {
      console.error('Error sending rejection notification:', notifError);
    }
  } catch (error) {
    console.error('Error rejecting payment request:', error);
    throw error;
  }
};

// Delete payment request (admin only)
export const deletePaymentRequest = async (requestId: string): Promise<void> => {
  try {
    const requestRef = doc(db, COLLECTION_NAME, requestId);
    await deleteDoc(requestRef);
  } catch (error) {
    console.error('Error deleting payment request:', error);
    throw error;
  }
};
