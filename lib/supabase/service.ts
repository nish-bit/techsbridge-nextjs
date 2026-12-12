// A Supabase client that uses the service role key. It bypasses row-level
// security, so it is used only by /api/careers/apply to save new applications
// and resumes. Never import this from a client component.

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseServiceConfig } from "./config";

let cached: SupabaseClient | null = null;

export function getServiceClient(): SupabaseClient | null {
  if (cached) return cached;
  const config = getSupabaseServiceConfig();
  if (!config) return null;
  cached = createClient(config.url, config.serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return cached;
}
