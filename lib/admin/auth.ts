// Checks that the person viewing an admin page is signed in AND on the
// admin list (the admin_users table). Used by every admin page and action.

import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { User } from "@supabase/supabase-js";
import { getSessionClient } from "@/lib/supabase/server";

type SessionClient = NonNullable<Awaited<ReturnType<typeof getSessionClient>>>;

export type AdminCheck =
  | { status: "not-configured" }
  | { status: "signed-out" }
  | { status: "not-admin"; user: User }
  | { status: "admin"; user: User; supabase: SessionClient };

export async function checkAdmin(): Promise<AdminCheck> {
  // Always check at request time, never at build time.
  await connection();
  const supabase = await getSessionClient();
  if (!supabase) return { status: "not-configured" };
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { status: "signed-out" };
  const { data: isAdmin, error } = await supabase.rpc("is_admin");
  if (error || isAdmin !== true) return { status: "not-admin", user };
  return { status: "admin", user, supabase };
}

/** For admin pages: returns the admin's client, or sends them to the login page. */
export async function requireAdmin(): Promise<{ user: User; supabase: SessionClient }> {
  const result = await checkAdmin();
  if (result.status !== "admin") redirect("/admin/login");
  return { user: result.user, supabase: result.supabase };
}

/** Only allow redirects back into the admin area after login. */
export function safeAdminPath(next: unknown): string {
  if (typeof next !== "string") return "/admin/applications";
  if (!next.startsWith("/admin/") || next.startsWith("//") || next.startsWith("/admin/login")) {
    return "/admin/applications";
  }
  return next;
}
