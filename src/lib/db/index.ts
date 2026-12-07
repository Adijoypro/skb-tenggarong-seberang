import { localDb } from './local';
import { isSupabaseConfigured, supabaseDb } from './supabase';

export function getDb() {
  return isSupabaseConfigured() ? supabaseDb : localDb;
}

export { isSupabaseConfigured };
