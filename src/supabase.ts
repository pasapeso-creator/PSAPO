import { createClient } from '@supabase/supabase-js';

// Sanitize variables (remove whitespace and potential quotes)
const clean = (val: string | undefined) => val?.trim().replace(/^["']|["']$/g, '') || '';

const supabaseUrl = clean(import.meta.env.VITE_SUPABASE_URL);
const supabaseAnonKey = clean(import.meta.env.VITE_SUPABASE_ANON_KEY);

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('CRITICAL ERROR: Missing Supabase environment variables! Check Vercel settings.');
} else {
  console.log(`[Supabase] Initializing with URL: ${supabaseUrl.substring(0, 15)}...`);
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});
