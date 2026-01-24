import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('CRITICAL ERROR: Missing Supabase environment variables! Check Vercel settings.');
  // We don't throw here to avoid crashing the entire app bundle execution.
  // Instead, we let it fail gracefully on requests or show a diagnostic UI.
}

// Fallback to empty string to prevent createClient from throwing immediately if vars are missing
export const supabase = createClient(supabaseUrl || '', supabaseAnonKey || '');
