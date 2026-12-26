import { createClient } from "@supabase/supabase-js";
import { firebaseAuth } from "./firebase.js";

// Firebase ID tokens are validated by Supabase's Firebase third-party auth integration.
export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "https://bdgkumntmesiktehuwbm.supabase.co";
export const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_r6nnX3kxWnZl7qWHYYAYEg_aBxA7dNk";

export const supabase = createClient(supabaseUrl, supabaseKey, {
  accessToken: async () => (await firebaseAuth.currentUser?.getIdToken()) ?? null,
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});
