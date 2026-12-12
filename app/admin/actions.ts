"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { checkAdmin, safeAdminPath } from "@/lib/admin/auth";
import { isApplicationStatus } from "@/lib/careers/status";
import { APPLICATIONS_TABLE } from "@/lib/supabase/config";
import { getSessionClient } from "@/lib/supabase/server";
import { isValidEmail } from "@/lib/utils";

export type FormState = { error?: string; success?: string };

export async function signInAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!isValidEmail(email) || !password) return { error: "Enter your email and password." };
  if (password.length > 200) return { error: "Email or password is incorrect." };

  const supabase = await getSessionClient();
  if (!supabase) return { error: "The admin area isn't set up yet." };

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "Email or password is incorrect." };

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin !== true) {
    await supabase.auth.signOut();
    return { error: "This account doesn't have access to the admin area." };
  }

  redirect(safeAdminPath(formData.get("next")));
}

export async function signOutAction(): Promise<void> {
  const supabase = await getSessionClient();
  if (supabase) await supabase.auth.signOut();
  redirect("/admin/login");
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function updateApplicationAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const id = String(formData.get("id") ?? "");
  const status = formData.get("status");
  const notesRaw = formData.get("notes");
  if (!UUID_RE.test(id)) return { error: "Unknown application." };
  if (!isApplicationStatus(status)) return { error: "Choose a valid status." };
  const notes = typeof notesRaw === "string" ? notesRaw.trim().slice(0, 4000) : "";

  const check = await checkAdmin();
  if (check.status !== "admin") return { error: "Your session has ended. Please sign in again." };

  const { data, error } = await check.supabase
    .from(APPLICATIONS_TABLE)
    .update({ status, admin_notes: notes || null })
    .eq("id", id)
    .select("id");
  if (error || !data || data.length === 0) {
    return { error: "Couldn't save the change. Please try again." };
  }

  revalidatePath("/admin/applications");
  revalidatePath(`/admin/applications/${id}`);
  return { success: "Saved." };
}
