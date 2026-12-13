import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const isSupabaseConfigured = Boolean(url && publishableKey)
// Keep auth only in memory: refreshing or closing the browser requires a fresh admin login.
export const supabase = isSupabaseConfigured ? createClient(url, publishableKey, {
  auth: { persistSession: false, autoRefreshToken: true, detectSessionInUrl: true }
}) : null