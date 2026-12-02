import { createClient } from '@supabase/supabase-js';
import type { Database } from '../types/database';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const initializeSupabase = (url?: string, anonKey?: string) => {
  const isConfigured = Boolean(
    url &&
      anonKey &&
      url.trim().startsWith('http') &&
      anonKey.trim().length > 10
  );

  return {
    isConfigured,
    client: isConfigured
      ? createClient<Database>(url!.trim(), anonKey!.trim(), {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
          },
        })
      : null,
  };
};

const supabaseInitialization = initializeSupabase(supabaseUrl, supabaseAnonKey);

export const isSupabaseConfigured = supabaseInitialization.isConfigured;
export const supabase = supabaseInitialization.client;
