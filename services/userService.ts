import { supabase } from '../src/supabase';
import { AppUser } from '../types';

// Get user by ID
export const getUser = async (userId: string): Promise<AppUser | null> => {
  try {
    const { data: user, error: userError } = await supabase.auth.getUser();
    if (userError) throw userError;

    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    
    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw error;
    }
    
    return {
      uid: userId,
      email: profile.email,
      displayName: profile.display_name,
      photoURL: profile.photo_url,
      createdAt: new Date(profile.created_at),
      accountType: profile.account_type || 'free',
      subscriptionExpiresAt: profile.subscription_expires_at ? new Date(profile.subscription_expires_at) : null,
      credits: profile.credits ?? 0,
      totalCreditsUsed: profile.total_credits_used || 0,
      isAdmin: profile.is_admin || false,
    };
  } catch (error) {
    console.error('Error getting user:', error);
    throw error;
  }
};

// Update user credits
export const updateUserCredits = async (userId: string, creditsToDeduct: number): Promise<boolean> => {
  try {
    // 1. Get current credits to check balance
    const { data: profile, error: fetchError } = await supabase
        .from('profiles')
        .select('credits, total_credits_used')
        .eq('id', userId)
        .single();
    
    if (fetchError || !profile) return false;
    
    if (profile.credits < creditsToDeduct) return false;

    // 2. Update credits using increment logic (manual calculation for now as rpc is complex to setup initially)
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ 
        credits: profile.credits - creditsToDeduct,
        total_credits_used: (profile.total_credits_used || 0) + creditsToDeduct
      })
      .eq('id', userId);
    
    if (updateError) throw updateError;
    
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
    const { data: profile, error: fetchError } = await supabase
        .from('profiles')
        .select('credits')
        .eq('id', userId)
        .single();
        
    if (fetchError) throw new Error('User not found');
    
    const currentCredits = profile.credits ?? 0;
    const now = new Date();
    const expiresAt = new Date(now);
    
    // Determine credits to add
    const newCredits = customCredits !== undefined 
      ? customCredits 
      : (plan === 'monthly' ? 100 : 300);
    
    if (plan === 'monthly') {
      expiresAt.setMonth(expiresAt.getMonth() + 1);
    } else {
      expiresAt.setMonth(expiresAt.getMonth() + 3);
    }
    
    const { error: updateError } = await supabase
      .from('profiles')
      .update({
        account_type: plan,
        subscription_expires_at: expiresAt.toISOString(),
        credits: currentCredits + newCredits,
      })
      .eq('id', userId);
      
    if (updateError) throw updateError;
    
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
