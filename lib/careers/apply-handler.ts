// The logic behind POST /api/careers/apply, kept separate from the route so it
// can be tested without a database. app/api/careers/apply/route.ts wires it to
// Supabase and Resend.

import { getPosition, isPositionOpen } from "./positions";
import {
  MAX_RESUME_BYTES,
  MAX_RESUME_LABEL,
  hasPdfSignature,
  validateApplication,
  validateResumeMeta,
  type ApplicationInput,
} from "./validation";

/** Requests bigger than this are refused before the body is read. */
export const MAX_REQUEST_BYTES = MAX_RESUME_BYTES + 256 * 1024;

export type ApplicationRow = ApplicationInput & {
  id: string;
  resumePath: string;
  ipHash: string;
};

export type InsertResult = { ok: true } | { ok: false; duplicate: boolean };

export type ApplyDeps = {
  /** Records an attempt; resolves to false when this IP has made too many recently. */
  allowAttempt(ipHash: string): Promise<boolean>;
  hasExistingApplication(email: string, position: string): Promise<boolean>;
  uploadResume(path: string, bytes: Uint8Array): Promise<void>;
  removeResume(path: string): Promise<void>;
  insertApplication(row: ApplicationRow): Promise<InsertResult>;
  /** Runs after the response is sent (Next's `after`). */
  schedule(task: () => Promise<unknown>): void;
  sendConfirmation(args: { to: string; fullName: string; positionTitle: string }): Promise<unknown>;
  hashIp(ip: string): Promise<string>;
  newId(): string;
  now(): Date;
};

type JsonBody = {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
};

function json(body: JsonBody, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

/** Refuses cross-site posts. Requests with no Origin header (some older browsers) are allowed. */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

const GENERIC_ERROR = "Something went wrong on our side. Please try again in a few minutes.";

export async function handleApply(request: Request, deps: ApplyDeps | null): Promise<Response> {
  if (!deps) {
    return json(
      { ok: false, error: "Applications aren't open on the website yet. Please try again later." },
      503
    );
  }

  if (!isSameOrigin(request)) return json({ ok: false, error: "Request not allowed." }, 403);

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("multipart/form-data")) {
    return json({ ok: false, error: "Please submit the application form." }, 415);
  }

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (declaredLength > MAX_REQUEST_BYTES) {
    return json({ ok: false, error: `Your resume must be ${MAX_RESUME_LABEL} or smaller.` }, 413);
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ ok: false, error: "We couldn't read the form. Please try again." }, 400);
  }

  // Honeypot: a field people never see. Bots that fill it get a normal-looking
  // success response, and nothing is stored.
  const trap = form.get("hp_extra");
  if (typeof trap === "string" && trap.trim() !== "") return json({ ok: true }, 200);

  const fields: Record<string, unknown> = {};
  for (const [key, value] of form.entries()) {
    if (typeof value === "string") fields[key] = value;
  }

  const { data, errors } = validateApplication(fields);
  const resume = form.get("resume");
  const resumeFile = resume instanceof File ? resume : null;
  const resumeError = validateResumeMeta(resumeFile);
  if (resumeError) errors.resume = resumeError;

  if (!data || Object.keys(errors).length > 0) {
    return json({ ok: false, error: "Please fix the highlighted fields.", fieldErrors: errors }, 400);
  }

  const position = getPosition(data.position);
  if (!position) {
    return json({ ok: false, error: "Please choose an internship position.", fieldErrors: { position: "Please choose an internship position." } }, 400);
  }
  if (!isPositionOpen(position, deps.now())) {
    return json({ ok: false, error: `Applications for ${position.title} are closed.` }, 410);
  }

  const bytes = new Uint8Array(await resumeFile!.arrayBuffer());
  if (bytes.byteLength > MAX_RESUME_BYTES) {
    return json({ ok: false, error: `Your resume must be ${MAX_RESUME_LABEL} or smaller.`, fieldErrors: { resume: `Your resume must be ${MAX_RESUME_LABEL} or smaller.` } }, 413);
  }
  if (!hasPdfSignature(bytes)) {
    return json({ ok: false, error: "Your resume must be a PDF file.", fieldErrors: { resume: "Your resume must be a PDF file." } }, 400);
  }

  try {
    const ipHash = await deps.hashIp(clientIp(request));
    if (!(await deps.allowAttempt(ipHash))) {
      return json({ ok: false, error: "Too many applications from this network. Please try again in an hour." }, 429);
    }

    const duplicateMessage = `You've already applied for ${position.title} with this email. We'll be in touch about your application.`;
    if (await deps.hasExistingApplication(data.email, data.position)) {
      return json({ ok: false, error: duplicateMessage }, 409);
    }

    const id = deps.newId();
    const resumePath = `${data.position}/${id}.pdf`;
    await deps.uploadResume(resumePath, bytes);

    const inserted = await deps.insertApplication({ ...data, id, resumePath, ipHash });
    if (!inserted.ok) {
      await deps.removeResume(resumePath).catch(() => undefined);
      if (inserted.duplicate) return json({ ok: false, error: duplicateMessage }, 409);
      return json({ ok: false, error: GENERIC_ERROR }, 500);
    }

    deps.schedule(() =>
      deps.sendConfirmation({ to: data.email, fullName: data.fullName, positionTitle: position.title })
    );

    return json({ ok: true }, 201);
  } catch (err) {
    console.error("[careers] application failed", err instanceof Error ? err.message : "unknown error");
    return json({ ok: false, error: GENERIC_ERROR }, 500);
  }
}
