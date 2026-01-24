import { supabase } from '../src/supabase';
import { PaymentRequest } from '../types';
import { activateSubscription } from './userService';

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
    
    const { data, error } = await supabase
      .from('payment_requests')
      .insert({
        user_id: userId,
        email: userEmail,
        phone,
        plan,
        // userName and amount not being stored in current schema provided, but can be added if schema updated
      })
      .select('id')
      .single();
    
    if (error) throw error;
    
    return data.id;
  } catch (error) {
    console.error('Error creating payment request:', error);
    throw error;
  }
};

// Get all payment requests (for admin)
export const getAllPaymentRequests = async (
  statusFilter?: 'pending' | 'approved' | 'rejected'
): Promise<PaymentRequest[]> => {
  try {
    let query = supabase
      .from('payment_requests')
      .select('*')
      .order('created_at', { ascending: false });

    if (statusFilter) {
      query = query.eq('status', statusFilter);
    }
    
    const { data, error } = await query;
    if (error) throw error;
    
    // Need to fetch user profile data for name if not stored in request
    // For now assuming simplified data structure or join could be used
    
    return data.map((req: any) => ({
      id: req.id,
      userId: req.user_id,
      userEmail: req.email,
      userName: 'User', // Placeholder as schema doesn't store name directly
      phone: req.phone,
      plan: req.plan as any,
      amount: req.plan === 'monthly' ? 50 : 150,
      status: req.status as any,
      createdAt: new Date(req.created_at),
      reviewedAt: null, // Schema update needed for these
      reviewedBy: null,
    }));
  } catch (error) {
    console.error('Error getting payment requests:', error);
    throw error;
  }
};

// Get user's payment requests
export const getUserPaymentRequests = async (userId: string): Promise<PaymentRequest[]> => {
  try {
    const { data, error } = await supabase
      .from('payment_requests')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    
    return data.map((req: any) => ({
      id: req.id,
      userId: req.user_id,
      userEmail: req.email,
      userName: 'User', 
      phone: req.phone,
      plan: req.plan as any,
      amount: req.plan === 'monthly' ? 50 : 150,
      status: req.status as any,
      createdAt: new Date(req.created_at),
      reviewedAt: null,
      reviewedBy: null,
    }));
  } catch (error) {
    console.error('Error getting user payment requests:', error);
    throw error;
  }
};

// Check if user has pending request
export const hasPendingRequest = async (userId: string): Promise<boolean> => {
  try {
    const { data, error } = await supabase
      .from('payment_requests')
      .select('id')
      .eq('user_id', userId)
      .eq('status', 'pending')
      .maybeSingle();

    if (error) throw error;
    return !!data;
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
    const { data: request, error: fetchError } = await supabase
        .from('payment_requests')
        .select('*')
        .eq('id', requestId)
        .single();
        
    if (fetchError || !request) throw new Error('Request not found');
    
    if (request.status === 'approved') {
      throw new Error('Request already approved');
    }
    
    // Activate user subscription first
    // Note: request.user_id maps to profiles table id
    const { credits } = await activateSubscription(request.user_id, request.plan as any, customCredits);
    
    // Update request status
    const { error: updateError } = await supabase
      .from('payment_requests')
      .update({
        status: 'approved',
        // reviewedAt/By columns would need to be added to schema if critical
      })
      .eq('id', requestId);

    if (updateError) throw updateError;
    
    // Send notification (skipping for now as notificationService is Firebase based)
    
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
    const { error } = await supabase
      .from('payment_requests')
      .update({
        status: 'rejected'
      })
      .eq('id', requestId);
      
    if (error) throw error;
  } catch (error) {
    console.error('Error rejecting payment request:', error);
    throw error;
  }
};

// Delete payment request (admin only)
export const deletePaymentRequest = async (requestId: string): Promise<void> => {
  try {
    const { error } = await supabase
      .from('payment_requests')
      .delete()
      .eq('id', requestId);
      
    if (error) throw error;
  } catch (error) {
    console.error('Error deleting payment request:', error);
    throw error;
  }
};
