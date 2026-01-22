import { doc, getDoc, updateDoc, increment } from 'firebase/firestore';
import { db } from '../firebase';
import { AppUser } from '../types';

// Get user by ID
export const getUser = async (userId: string): Promise<AppUser | null> => {
  try {
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);
    
    if (userSnap.exists()) {
      const data = userSnap.data();
      return {
        uid: userId,
        email: data.email,
        displayName: data.displayName,
        photoURL: data.photoURL,
        createdAt: data.createdAt?.toDate() || new Date(),
        accountType: data.accountType || 'free',
        subscriptionExpiresAt: data.subscriptionExpiresAt?.toDate() || null,
        credits: data.credits ?? 0,
        totalCreditsUsed: data.totalCreditsUsed || 0,
        isAdmin: data.isAdmin || false,
      };
    }
    return null;
  } catch (error) {
    console.error('Error getting user:', error);
    throw error;
  }
};

// Update user credits
export const updateUserCredits = async (userId: string, creditsToDeduct: number): Promise<boolean> => {
  try {
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);
    
    if (!userSnap.exists()) return false;
    
    const currentCredits = userSnap.data().credits || 0;
    if (currentCredits < creditsToDeduct) return false;
    
    await updateDoc(userRef, {
      credits: increment(-creditsToDeduct),
      totalCreditsUsed: increment(creditsToDeduct),
    });
    
    return true;
  } catch (error) {
    console.error('Error updating credits:', error);
    throw error;
  }
};

// Activate subscription
export const activateSubscription = async (
  userId: string, 
  plan: 'monthly' | 'quarterly',
  customCredits?: number
): Promise<{ success: boolean; credits: number }> => {
  try {
    const userRef = doc(db, 'users', userId);
    
    // First, read current user data
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
      throw new Error('User not found');
    }
    
    const currentData = userSnap.data();
    const currentCredits = currentData.credits ?? 0;
    
    const now = new Date();
    const expiresAt = new Date(now);
    
    // Determine credits to add: custom or default based on plan
    const newCredits = customCredits !== undefined 
      ? customCredits 
      : (plan === 'monthly' ? 100 : 300);
    
    if (plan === 'monthly') {
      expiresAt.setMonth(expiresAt.getMonth() + 1);
    } else {
      expiresAt.setMonth(expiresAt.getMonth() + 3);
    }
    
    // Update user with new subscription data
    await updateDoc(userRef, {
      accountType: plan,
      subscriptionExpiresAt: expiresAt,
      credits: currentCredits + newCredits,
    });
    
    return { success: true, credits: newCredits };
  } catch (error) {
    console.error('Error activating subscription:', error);
    throw error;
  }
};

// Check if subscription is active
export const isSubscriptionActive = (user: AppUser): boolean => {
  if (user.accountType === 'free') return false;
  if (!user.subscriptionExpiresAt) return false;
  return new Date() < user.subscriptionExpiresAt;
};
