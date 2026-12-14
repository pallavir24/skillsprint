import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Keep the app usable when Supabase credentials are not configured.
// The service layer already handles request errors and falls back to
// LocalStorage, so an absent client simply behaves like an offline session.
export const supabase =
  supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null