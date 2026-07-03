import { createClient } from '@supabase/supabase-js'
import type { Database } from '../types/database.types'

// The ONE createClient call in the app. All Supabase access lives under src/data/;
// UI must never import this client directly (see CLAUDE.md).
const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !anonKey) {
  throw new Error(
    'Missing Supabase env vars. Copy .env.example to .env.local and set ' +
      'VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
  )
}

export const supabase = createClient<Database>(url, anonKey)
