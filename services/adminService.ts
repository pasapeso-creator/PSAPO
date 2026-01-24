import { supabase } from '../src/supabase';
import { AppUser } from '../types';

// Convert Supabase profile to AppUser type
const mapProfileToAppUser = (data: any): AppUser => {
  return {
    uid: data.id,
    email: data.email || '',
    displayName: data.display_name || 'مستخدم',
    photoURL: data.photo_url || '',
    createdAt: new Date(data.created_at),
    accountType: data.account_type || 'free',
    subscriptionExpiresAt: data.subscription_expires_at 
      ? new Date(data.subscription_expires_at) 
      : null,
    credits: data.credits ?? 0,
    totalCreditsUsed: data.total_credits_used || 0,
    isAdmin: data.is_admin || false,
  };
};

// Get all users (admin only)
export const getAllUsers = async (
  limitCount: number = 50
): Promise<AppUser[]> => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limitCount);
      
    if (error) throw error;
    
    return data.map(mapProfileToAppUser);
  } catch (error) {
    console.error('Error getting all users:', error);
    throw error;
  }
};

// Search users by name or email
export const searchUsers = async (searchQuery: string): Promise<AppUser[]> => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .or(`email.ilike.%${searchQuery}%,display_name.ilike.%${searchQuery}%`)
      .limit(50);

    if (error) throw error;
    return data.map(mapProfileToAppUser);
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
     const { data: profile, error: fetchError } = await supabase
        .from('profiles')
        .select('credits')
        .eq('id', userId)
        .single();
    
    if (fetchError || !profile) throw new Error('User not found');
    
    const newCredits = Math.max(0, (profile.credits || 0) + creditsToAdd);
    
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ credits: newCredits })
      .eq('id', userId);
      
    if (updateError) throw updateError;
    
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
    const { error } = await supabase
      .from('profiles')
      .update({ credits: Math.max(0, credits) })
      .eq('id', userId);
      
    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error setting user credits:', error);
    throw error;
  }
};

// Toggle admin status (admin only)
export const toggleAdminStatus = async (userId: string): Promise<boolean> => {
  try {
    const { data: profile, error: fetchError } = await supabase
        .from('profiles')
        .select('is_admin')
        .eq('id', userId)
        .single();
        
    if (fetchError) throw new Error('User not found');
    
    const newStatus = !profile.is_admin;
    
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ is_admin: newStatus })
      .eq('id', userId);
      
    if (updateError) throw updateError;
    
    return newStatus;
  } catch (error) {
    console.error('Error toggling admin status:', error);
    throw error;
  }
};

// Get user by ID (admin only)
export const getUserById = async (userId: string): Promise<AppUser | null> => {
  try {
    const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
    
    if (error) {
        if (error.code === 'PGRST116') return null;
        throw error;
    }
    
    return mapProfileToAppUser(data);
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
    const { data, error } = await supabase
      .from('profiles')
      .select('credits, account_type, is_admin');
      
    if (error) throw error;
    
    return {
      totalUsers: data.length,
      subscribedUsers: data.filter((u: any) => u.account_type !== 'free').length,
      adminUsers: data.filter((u: any) => u.is_admin).length,
      totalCredits: data.reduce((sum: number, u: any) => sum + (u.credits || 0), 0),
    };
  } catch (error) {
    console.error('Error getting users stats:', error);
    throw error;
  }
};

// Reset entire database (Disabled for Supabase migration safety)
export const resetDatabase = async (currentAdminId: string): Promise<{ success: boolean; message: string }> => {
  // Resetting database via client-side in Supabase is risky and requires careful RLS handling.
  // For now, we disabled this to prevent accidental data loss during migration.
  return { success: false, message: 'Database reset is disabled during migration.' };
};
