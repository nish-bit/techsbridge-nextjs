import { after } from "next/server";
import { handleApply, type ApplyDeps } from "@/lib/careers/apply-handler";
import { sendConfirmationEmail } from "@/lib/careers/email";
import { APPLICATIONS_TABLE, RESUME_BUCKET, getSupabaseServiceConfig } from "@/lib/supabase/config";
import { getServiceClient } from "@/lib/supabase/service";

export const runtime = "nodejs";
export const maxDuration = 30;

/** Applications allowed from one network per hour. */
const ATTEMPTS_PER_HOUR = 5;

async function hmacHex(key: string, value: string): Promise<string> {
  const enc = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    enc.encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", cryptoKey, enc.encode(value));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

function buildDeps(): ApplyDeps | null {
  const supabase = getServiceClient();
  const config = getSupabaseServiceConfig();
  if (!supabase || !config) return null;

  return {
    async allowAttempt(ipHash) {
      const { data, error } = await supabase.rpc("record_apply_attempt", {
        p_ip_hash: ipHash,
        p_max_attempts: ATTEMPTS_PER_HOUR,
        p_window_seconds: 3600,
      });
      if (error) throw new Error(`rate limit check failed: ${error.code ?? error.message}`);
      return data === true;
    },
    async hasExistingApplication(email, position) {
      const { data, error } = await supabase
        .from(APPLICATIONS_TABLE)
        .select("id")
        .eq("email", email)
        .eq("position", position)
        .limit(1);
      if (error) throw new Error(`duplicate check failed: ${error.code ?? error.message}`);
      return (data?.length ?? 0) > 0;
    },
    async uploadResume(path, bytes) {
      const { error } = await supabase.storage.from(RESUME_BUCKET).upload(path, bytes, {
        contentType: "application/pdf",
        upsert: false,
      });
      if (error) throw new Error(`resume upload failed: ${error.message}`);
    },
    async removeResume(path) {
      await supabase.storage.from(RESUME_BUCKET).remove([path]);
    },
    async insertApplication(row) {
      const { error } = await supabase.from(APPLICATIONS_TABLE).insert({
        id: row.id,
        position: row.position,
        full_name: row.fullName,
        email: row.email,
        phone: row.phone,
        college: row.college,
        degree: row.degree,
        current_year: row.currentYear,
        skills: row.skills,
        linkedin_url: row.linkedinUrl,
        github_url: row.githubUrl,
        portfolio_url: row.portfolioUrl,
        motivation: row.motivation,
        resume_path: row.resumePath,
        ip_hash: row.ipHash,
      });
      if (!error) return { ok: true };
      if (error.code === "23505") return { ok: false, duplicate: true };
      console.error("[careers] insert failed", error.code ?? error.message);
      return { ok: false, duplicate: false };
    },
    schedule(task) {
      after(task);
    },
    sendConfirmation: sendConfirmationEmail,
    hashIp: (ip) => hmacHex(config.serviceRoleKey, `apply-ip:${ip}`),
    newId: () => crypto.randomUUID(),
    now: () => new Date(),
  };
}

export async function POST(request: Request) {
  return handleApply(request, buildDeps());
}
