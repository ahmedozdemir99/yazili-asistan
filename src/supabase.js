import { createClient } from "@supabase/supabase-js";
// These are public client settings; row-level security protects every user's records.
export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "https://bdgkumntmesiktehuwbm.supabase.co";
export const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_r6nnX3kxWnZl7qWHYYAYEg_aBxA7dNk";
export const supabase = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
