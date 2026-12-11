import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/** Supabase is OPTIONAL. If env vars are missing, the app uses the local JSON store (lib/store.ts)
 *  and the admin Settings page shows "Supabase not connected". No keys are ever hardcoded. */
export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

let client: SupabaseClient | null = null;
export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!client) {
    client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  }
  return client;
}
