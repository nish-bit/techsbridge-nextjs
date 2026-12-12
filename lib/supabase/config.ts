// Supabase settings, read from environment variables (see .env.example).
// These files are only imported by server code: the service role key must
// never reach the browser.

export const RESUME_BUCKET = "resumes";
export const APPLICATIONS_TABLE = "internship_applications";

export function getSupabasePublicConfig(): { url: string; publishableKey: string } | null {
  const url = process.env.SUPABASE_URL;
  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !publishableKey) return null;
  return { url, publishableKey };
}

export function getSupabaseServiceConfig(): { url: string; serviceRoleKey: string } | null {
  const url = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) return null;
  return { url, serviceRoleKey };
}
