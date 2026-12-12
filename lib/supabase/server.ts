// A Supabase client that acts as the signed-in admin, using the session
// cookie. Row-level security in the database decides what it may read or
// change, so an account that isn't on the admin list sees nothing.

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabasePublicConfig } from "./config";

export async function getSessionClient() {
  const config = getSupabasePublicConfig();
  if (!config) return null;
  const cookieStore = await cookies();
  return createServerClient(config.url, config.publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
        } catch {
          // Called from a Server Component, where cookies can't be set.
          // The proxy refreshes the session on the next request instead.
        }
      },
    },
  });
}
