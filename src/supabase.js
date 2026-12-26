import { createClient } from "@supabase/supabase-js";
// These are public client settings; row-level security protects every user's records.
const url = import.meta.env.VITE_SUPABASE_URL || "https://bdgkumntmesiktehuwbm.supabase.co";
const key = import.meta.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_r6nnX3kxWnZl7qWHYYAYEg_aBxA7dNk";
export const supabase = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
