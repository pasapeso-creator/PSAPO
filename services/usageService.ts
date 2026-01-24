import { supabase } from '../src/supabase';
import { UsageRecord } from '../types';

// Record a usage
export const recordUsage = async (
  userId: string,
  action: 'assignment' | 'report' | 'presentation' | 'quiz' | 'sheet',
  creditsUsed: number = 1,
  details: string = ''
): Promise<string> => {
  try {
    const { data, error } = await supabase
      .from('usage_logs')
      .insert({
        user_id: userId,
        action_type: action,
        amount: creditsUsed,
        // details column wasn't in original schema but can be added if needed, skipping for now based on sql provided
      })
      .select('id')
      .single();
    
    if (error) throw error;
    
    return data.id;
  } catch (error) {
    console.error('Error recording usage:', error);
    throw error;
  }
};

// Get user's usage history
export const getUserUsageHistory = async (
  userId: string,
  limitCount: number = 50
): Promise<UsageRecord[]> => {
  try {
    const { data, error } = await supabase
      .from('usage_logs')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limitCount);

    if (error) throw error;
    
    return data.map((record: any) => ({
      id: record.id,
      userId: record.user_id,
      action: record.action_type as any,
      creditsUsed: record.amount,
      createdAt: new Date(record.created_at),
      details: '', // Default empty as it's not in schema currently
    }));
  } catch (error) {
    console.error('Error getting usage history:', error);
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
