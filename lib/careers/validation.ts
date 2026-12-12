// Validation shared by the application form (in the browser) and the
// /api/careers/apply route (on the server). The server always re-validates;
// the browser check only gives faster feedback.

import { isValidEmail, isValidPhone, sanitizeText } from "@/lib/utils";
import { isPositionSlug, type PositionSlug } from "./positions";

export const CURRENT_YEAR_OPTIONS = [
  "1st year",
  "2nd year",
  "3rd year",
  "4th year",
  "5th year",
  "Graduated",
] as const;

export type CurrentYear = (typeof CURRENT_YEAR_OPTIONS)[number];

/** Vercel functions accept request bodies up to 4.5 MB, so the resume limit stays below that. */
export const MAX_RESUME_BYTES = 4 * 1024 * 1024;
export const MAX_RESUME_LABEL = "4 MB";

export const LIMITS = {
  fullName: 120,
  email: 200,
  phone: 30,
  college: 160,
  degree: 120,
  skills: 500,
  url: 300,
  motivationMin: 50,
  motivation: 2000,
  maxSkills: 20,
  skill: 50,
} as const;

export type ApplicationInput = {
  fullName: string;
  email: string;
  phone: string;
  college: string;
  degree: string;
  currentYear: CurrentYear;
  position: PositionSlug;
  skills: string[];
  linkedinUrl: string | null;
  githubUrl: string | null;
  portfolioUrl: string | null;
  motivation: string;
};

export type ApplicationField =
  | "fullName"
  | "email"
  | "phone"
  | "college"
  | "degree"
  | "currentYear"
  | "position"
  | "skills"
  | "linkedinUrl"
  | "githubUrl"
  | "portfolioUrl"
  | "motivation"
  | "consent"
  | "resume";

export type FieldErrors = Partial<Record<ApplicationField, string>>;

function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}

/** Collapse inner whitespace so "  Rahul   Sharma " becomes "Rahul Sharma". */
function clean(value: unknown, max: number): string {
  return sanitizeText(str(value).replace(/\s+/g, " "), max);
}

/** Like clean(), but keeps line breaks for long answers. */
function cleanMultiline(value: unknown, max: number): string {
  return sanitizeText(
    str(value)
      .replace(/\r\n?/g, "\n")
      .replace(/[^\S\n]+/g, " ")
      .replace(/\n{3,}/g, "\n\n"),
    max
  );
}

export function parseSkills(value: unknown): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of str(value).split(/[,\n]/)) {
    const skill = sanitizeText(raw.replace(/\s+/g, " "), LIMITS.skill);
    const key = skill.toLowerCase();
    if (skill && !seen.has(key)) {
      seen.add(key);
      out.push(skill);
    }
  }
  return out;
}

/**
 * Returns a normalised https URL, null for an empty value, or "invalid".
 * When `hosts` is given, the URL must be on one of those domains (or a subdomain).
 */
export function normaliseUrl(value: unknown, hosts?: string[]): string | null | "invalid" {
  const raw = str(value).trim();
  if (!raw) return null;
  if (raw.length > LIMITS.url) return "invalid";
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return "invalid";
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return "invalid";
  if (url.username || url.password) return "invalid";
  const host = url.hostname.toLowerCase();
  if (!host.includes(".")) return "invalid";
  if (hosts && !hosts.some((h) => host === h || host.endsWith(`.${h}`))) return "invalid";
  url.protocol = "https:";
  return url.toString();
}

export function validateApplication(body: Record<string, unknown>): {
  data?: ApplicationInput;
  errors: FieldErrors;
} {
  const errors: FieldErrors = {};

  const fullName = clean(body.fullName, LIMITS.fullName);
  const email = clean(body.email, LIMITS.email).toLowerCase();
  const phone = clean(body.phone, LIMITS.phone);
  const college = clean(body.college, LIMITS.college);
  const degree = clean(body.degree, LIMITS.degree);
  const currentYear = clean(body.currentYear, 40);
  const position = clean(body.position, 60);
  const skills = parseSkills(body.skills);
  const motivation = cleanMultiline(body.motivation, LIMITS.motivation);
  const linkedinUrl = normaliseUrl(body.linkedinUrl, ["linkedin.com"]);
  const githubUrl = normaliseUrl(body.githubUrl, ["github.com"]);
  const portfolioUrl = normaliseUrl(body.portfolioUrl);
  const consent = body.consent === true || body.consent === "on" || body.consent === "true";

  if (fullName.length < 2) errors.fullName = "Please enter your full name.";
  if (!email) errors.email = "Email is required.";
  else if (!isValidEmail(email)) errors.email = "Enter a valid email address.";
  if (!phone) errors.phone = "Phone number is required.";
  else if (!isValidPhone(phone)) errors.phone = "Enter a valid phone number.";
  if (college.length < 2) errors.college = "Please enter your college or university.";
  if (degree.length < 2) errors.degree = "Please enter your degree or course.";
  if (!(CURRENT_YEAR_OPTIONS as readonly string[]).includes(currentYear))
    errors.currentYear = "Please select your current year.";
  if (!isPositionSlug(position)) errors.position = "Please choose an internship position.";
  if (skills.length === 0) errors.skills = "List at least one skill.";
  else if (skills.length > LIMITS.maxSkills)
    errors.skills = `List up to ${LIMITS.maxSkills} skills.`;
  if (linkedinUrl === "invalid") errors.linkedinUrl = "Enter a valid LinkedIn profile link.";
  if (githubUrl === "invalid") errors.githubUrl = "Enter a valid GitHub profile link.";
  if (portfolioUrl === "invalid") errors.portfolioUrl = "Enter a valid link, starting with https://.";
  if (motivation.length < LIMITS.motivationMin)
    errors.motivation = `Please write at least ${LIMITS.motivationMin} characters.`;
  if (!consent) errors.consent = "Please confirm so we can review your application.";

  if (Object.keys(errors).length > 0) return { errors };

  return {
    errors,
    data: {
      fullName,
      email,
      phone,
      college,
      degree,
      currentYear: currentYear as CurrentYear,
      position: position as PositionSlug,
      skills,
      linkedinUrl: linkedinUrl as string | null,
      githubUrl: githubUrl as string | null,
      portfolioUrl: portfolioUrl as string | null,
      motivation,
    },
  };
}

/** Checks a resume the browser picked, before upload. The server checks the file's bytes too. */
export function validateResumeMeta(file: { name: string; size: number; type: string } | null | undefined): string | null {
  if (!file || file.size === 0) return "Please attach your resume as a PDF.";
  const isPdfName = file.name.toLowerCase().endsWith(".pdf");
  if (!isPdfName || (file.type && file.type !== "application/pdf"))
    return "Your resume must be a PDF file.";
  if (file.size > MAX_RESUME_BYTES) return `Your resume must be ${MAX_RESUME_LABEL} or smaller.`;
  return null;
}

/** True when the bytes start with the PDF signature "%PDF-". */
export function hasPdfSignature(bytes: Uint8Array): boolean {
  const sig = [0x25, 0x50, 0x44, 0x46, 0x2d];
  if (bytes.length < sig.length) return false;
  return sig.every((b, i) => bytes[i] === b);
}
