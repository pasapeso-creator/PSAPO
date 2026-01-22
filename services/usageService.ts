import { 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  where, 
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import { db } from '../firebase';
import { UsageRecord } from '../types';

const COLLECTION_NAME = 'usageHistory';

// Firestore document data type
interface FirestoreUsageData {
  userId: string;
  action: 'assignment' | 'report' | 'presentation' | 'quiz' | 'sheet';
  creditsUsed: number;
  createdAt: Timestamp | null;
  details: string;
}

// Record a usage
export const recordUsage = async (
  userId: string,
  action: 'assignment' | 'report' | 'presentation' | 'quiz' | 'sheet',
  creditsUsed: number = 1,
  details: string = ''
): Promise<string> => {
  try {
    const docRef = await addDoc(collection(db, COLLECTION_NAME), {
      userId,
      action,
      creditsUsed,
      details,
      createdAt: serverTimestamp(),
    });
    
    return docRef.id;
  } catch (error) {
    console.error('Error recording usage:', error);
    throw error;
  }
};

// Get user's usage history - simplified query without orderBy
export const getUserUsageHistory = async (
  userId: string,
  limitCount: number = 50
): Promise<UsageRecord[]> => {
  try {
    // Simple query without orderBy to avoid index requirement
    const q = query(
      collection(db, COLLECTION_NAME),
      where('userId', '==', userId)
    );
    
    const querySnapshot = await getDocs(q);
    const records: UsageRecord[] = [];
    
    querySnapshot.forEach((docSnapshot) => {
      const data = docSnapshot.data() as FirestoreUsageData;
      records.push({
        id: docSnapshot.id,
        userId: data.userId,
        action: data.action,
        creditsUsed: data.creditsUsed,
        createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date(),
        details: data.details,
      });
    });
    
    // Sort by createdAt in memory (newest first) and limit
    records.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    
    return records.slice(0, limitCount);
  } catch (error) {
    console.error('Error getting usage history:', error);
    // Return empty array instead of throwing to prevent page crash
    return [];
  }
};

// Get action display name in Arabic
export const getActionDisplayName = (action: string): string => {
  const actionNames: Record<string, string> = {
    assignment: 'واجب',
    report: 'تقرير',
    presentation: 'عرض تقديمي',
    quiz: 'كويز',
    sheet: 'شيت',
  };
  return actionNames[action] || action;
};
