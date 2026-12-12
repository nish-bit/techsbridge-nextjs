// Application statuses. The values match the `application_status` enum in
// supabase/migrations/20261212000000_internship_applications.sql.

export const APPLICATION_STATUSES = [
  "applied",
  "under_review",
  "shortlisted",
  "interview",
  "selected",
  "rejected",
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  applied: "Applied",
  under_review: "Under Review",
  shortlisted: "Shortlisted",
  interview: "Interview",
  selected: "Selected",
  rejected: "Rejected",
};

export const STATUS_STYLES: Record<ApplicationStatus, string> = {
  applied: "border-sky-400/40 bg-sky-400/10 text-sky-500",
  under_review: "border-amber-400/40 bg-amber-400/10 text-amber-500",
  shortlisted: "border-violet-400/40 bg-violet-400/10 text-violet-500",
  interview: "border-indigo-400/40 bg-indigo-400/10 text-indigo-500",
  selected: "border-emerald-400/40 bg-emerald-400/10 text-emerald-500",
  rejected: "border-rose-400/40 bg-rose-400/10 text-rose-500",
};

export function isApplicationStatus(value: unknown): value is ApplicationStatus {
  return typeof value === "string" && (APPLICATION_STATUSES as readonly string[]).includes(value);
}
