"use client";

import { useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, FileText, Loader2, ShieldCheck, Upload, X } from "lucide-react";
import { positions, type PositionSlug } from "@/lib/careers/positions";
import {
  CURRENT_YEAR_OPTIONS,
  LIMITS,
  MAX_RESUME_LABEL,
  validateApplication,
  validateResumeMeta,
  type ApplicationField,
  type FieldErrors,
} from "@/lib/careers/validation";
import { cn } from "@/lib/utils";

type Status = "idle" | "submitting" | "success" | "error";

const inputClass =
  "w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-sm text-[var(--text-1)] outline-none transition-colors focus:border-[var(--blue-2)] placeholder:text-[var(--text-3)] aria-[invalid=true]:border-red-400/70";

function Field({
  id,
  label,
  error,
  optional,
  hint,
  children,
  className,
}: {
  id: string;
  label: string;
  error?: string;
  optional?: boolean;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="flex items-baseline justify-between gap-2 text-sm font-medium text-[var(--text-2)]">
        <span>{label}</span>
        {optional && <span className="text-xs font-normal text-[var(--text-3)]">Optional</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-xs text-red-400">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-[var(--text-3)]">{hint}</p>
      ) : null}
    </div>
  );
}

function FieldGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-5">
      <legend className="mb-1 font-heading text-sm font-semibold uppercase tracking-wider text-[var(--blue-2)]">
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

export function ApplicationForm({ defaultPosition }: { defaultPosition: PositionSlug }) {
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState("");
  const [resume, setResume] = useState<File | null>(null);
  const [motivationLength, setMotivationLength] = useState(0);
  const [appliedFor, setAppliedFor] = useState("");
  const submittingRef = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const errorProps = (field: ApplicationField, id: string) => ({
    "aria-invalid": Boolean(errors[field]),
    "aria-describedby": errors[field] ? `${id}-error` : undefined,
  });

  function onResumeChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setResume(file);
    setErrors((prev) => ({ ...prev, resume: file ? validateResumeMeta(file) ?? undefined : undefined }));
  }

  function clearResume() {
    setResume(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  function focusFirstError(fieldErrors: FieldErrors) {
    const first = Object.keys(fieldErrors)[0];
    if (!first) return;
    const el = formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`);
    el?.focus();
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submittingRef.current) return;

    const form = e.currentTarget;
    const formData = new FormData(form);
    const fields: Record<string, unknown> = {};
    for (const [key, value] of formData.entries()) if (typeof value === "string") fields[key] = value;

    const { errors: fieldErrors } = validateApplication(fields);
    const resumeError = validateResumeMeta(resume);
    if (resumeError) fieldErrors.resume = resumeError;
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      setStatus("idle");
      setMessage("Please fix the highlighted fields.");
      focusFirstError(fieldErrors);
      return;
    }

    setErrors({});
    setMessage("");
    submittingRef.current = true;
    setStatus("submitting");

    try {
      const res = await fetch("/api/careers/apply", { method: "POST", body: formData });
      const result = (await res.json().catch(() => null)) as
        | { ok?: boolean; error?: string; fieldErrors?: FieldErrors }
        | null;
      if (!res.ok || !result?.ok) {
        if (result?.fieldErrors) {
          setErrors(result.fieldErrors);
          focusFirstError(result.fieldErrors);
        }
        setMessage(result?.error ?? "Something went wrong. Please try again.");
        setStatus("error");
        return;
      }
      const chosen = positions.find((p) => p.slug === fields.position);
      setAppliedFor(chosen?.title ?? "");
      setStatus("success");
      form.reset();
      clearResume();
      setMotivationLength(0);
    } catch {
      setMessage("We couldn't reach the server. Check your connection and try again.");
      setStatus("error");
    } finally {
      submittingRef.current = false;
    }
  }

  return (
    <AnimatePresence mode="wait">
      {status === "success" ? (
        <motion.div
          key="success"
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          className="rounded-[22px] border border-emerald-400/40 bg-emerald-400/5 p-10 text-center"
          role="status"
        >
          <CheckCircle2 size={44} className="mx-auto text-emerald-500" strokeWidth={1.6} />
          <h3 className="mt-5 font-heading text-xl font-semibold text-[var(--text-1)]">Application sent</h3>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[var(--text-2)]">
            Thanks for applying{appliedFor ? ` for ${appliedFor}` : ""}. We&apos;ve emailed you a confirmation.
            If your profile is a good fit, we&apos;ll be in touch about the next step.
          </p>
          <button
            type="button"
            onClick={() => setStatus("idle")}
            className="mt-6 text-sm font-semibold text-[var(--blue-2)] underline-offset-4 hover:underline"
          >
            Apply for another role
          </button>
        </motion.div>
      ) : (
        <motion.form
          key="form"
          ref={formRef}
          onSubmit={handleSubmit}
          noValidate
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="glass-card relative space-y-9 rounded-[22px] p-6 md:p-9"
          aria-busy={status === "submitting"}
        >
          <FieldGroup title="About you">
            <Field id="af-fullName" label="Full name" error={errors.fullName}>
              <input id="af-fullName" name="fullName" type="text" autoComplete="name" maxLength={LIMITS.fullName} required placeholder="Your full name" className={inputClass} {...errorProps("fullName", "af-fullName")} />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="af-email" label="Email" error={errors.email}>
                <input id="af-email" name="email" type="email" autoComplete="email" maxLength={LIMITS.email} required placeholder="you@example.com" className={inputClass} {...errorProps("email", "af-email")} />
              </Field>
              <Field id="af-phone" label="Phone" error={errors.phone}>
                <input id="af-phone" name="phone" type="tel" autoComplete="tel" maxLength={LIMITS.phone} required placeholder="+91 98765 43210" className={inputClass} {...errorProps("phone", "af-phone")} />
              </Field>
            </div>
          </FieldGroup>

          <FieldGroup title="Education">
            <Field id="af-college" label="College / University" error={errors.college}>
              <input id="af-college" name="college" type="text" autoComplete="organization" maxLength={LIMITS.college} required placeholder="e.g. Delhi University" className={inputClass} {...errorProps("college", "af-college")} />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="af-degree" label="Degree / Course" error={errors.degree}>
                <input id="af-degree" name="degree" type="text" maxLength={LIMITS.degree} required placeholder="e.g. B.Tech Computer Science" className={inputClass} {...errorProps("degree", "af-degree")} />
              </Field>
              <Field id="af-currentYear" label="Current year" error={errors.currentYear}>
                <select id="af-currentYear" name="currentYear" required defaultValue="" className={inputClass} {...errorProps("currentYear", "af-currentYear")}>
                  <option value="" disabled>
                    Select your year
                  </option>
                  {CURRENT_YEAR_OPTIONS.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </FieldGroup>

          <FieldGroup title="Role and skills">
            <Field id="af-position" label="Internship position" error={errors.position}>
              <select id="af-position" name="position" required defaultValue={defaultPosition} className={inputClass} {...errorProps("position", "af-position")}>
                {positions.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.title}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="af-skills" label="Skills" error={errors.skills} hint="Separate skills with commas, e.g. React, Tailwind CSS, Git">
              <input id="af-skills" name="skills" type="text" maxLength={LIMITS.skills} required placeholder="Your main skills" className={inputClass} {...errorProps("skills", "af-skills")} />
            </Field>
          </FieldGroup>

          <FieldGroup title="Links">
            <div className="grid gap-5 sm:grid-cols-3">
              <Field id="af-linkedinUrl" label="LinkedIn" optional error={errors.linkedinUrl}>
                <input id="af-linkedinUrl" name="linkedinUrl" type="url" inputMode="url" maxLength={LIMITS.url} placeholder="linkedin.com/in/you" className={inputClass} {...errorProps("linkedinUrl", "af-linkedinUrl")} />
              </Field>
              <Field id="af-githubUrl" label="GitHub" optional error={errors.githubUrl}>
                <input id="af-githubUrl" name="githubUrl" type="url" inputMode="url" maxLength={LIMITS.url} placeholder="github.com/you" className={inputClass} {...errorProps("githubUrl", "af-githubUrl")} />
              </Field>
              <Field id="af-portfolioUrl" label="Portfolio" optional error={errors.portfolioUrl}>
                <input id="af-portfolioUrl" name="portfolioUrl" type="url" inputMode="url" maxLength={LIMITS.url} placeholder="yourwebsite.com" className={inputClass} {...errorProps("portfolioUrl", "af-portfolioUrl")} />
              </Field>
            </div>
          </FieldGroup>

          <FieldGroup title="Resume">
            <div className="space-y-1.5">
              <label
                htmlFor="af-resume"
                className={cn(
                  "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-6 py-8 text-center transition-colors hover:border-[var(--blue-2)]",
                  errors.resume ? "border-red-400/70" : "border-[var(--border)]",
                  resume && !errors.resume && "border-[var(--blue-2)]/60 bg-[var(--blue-2)]/5"
                )}
              >
                {resume ? (
                  <FileText size={26} className="text-[var(--blue-2)]" />
                ) : (
                  <Upload size={26} className="text-[var(--blue-2)]" />
                )}
                <span className="text-sm font-medium text-[var(--text-1)]">
                  {resume ? resume.name : "Upload your resume"}
                </span>
                <span className="text-xs text-[var(--text-3)]">
                  {resume ? `${(resume.size / 1024 / 1024).toFixed(2)} MB` : `PDF only, up to ${MAX_RESUME_LABEL}`}
                </span>
              </label>
              <input
                ref={fileRef}
                id="af-resume"
                name="resume"
                type="file"
                accept="application/pdf,.pdf"
                required
                onChange={onResumeChange}
                className="sr-only"
                {...errorProps("resume", "af-resume")}
              />
              {resume && (
                <button type="button" onClick={clearResume} className="inline-flex items-center gap-1 text-xs text-[var(--text-3)] hover:text-[var(--text-1)]">
                  <X size={13} /> Remove file
                </button>
              )}
              {errors.resume && (
                <p id="af-resume-error" className="text-xs text-red-400">
                  {errors.resume}
                </p>
              )}
            </div>
          </FieldGroup>

          <FieldGroup title="Your answer">
            <Field id="af-motivation" label="Why do you want to join TechsBridge?" error={errors.motivation}>
              <textarea
                id="af-motivation"
                name="motivation"
                rows={6}
                maxLength={LIMITS.motivation}
                required
                onChange={(e) => setMotivationLength(e.target.value.trim().length)}
                placeholder="Tell us what you want to learn, what you've built, and why this role interests you."
                className={cn(inputClass, "resize-y")}
                {...errorProps("motivation", "af-motivation")}
              />
              <p className="text-right text-xs text-[var(--text-3)]">
                {motivationLength < LIMITS.motivationMin
                  ? `${LIMITS.motivationMin - motivationLength} more characters needed`
                  : `${motivationLength} / ${LIMITS.motivation}`}
              </p>
            </Field>
          </FieldGroup>

          {/* Hidden from people; bots that fill it are ignored. */}
          <div aria-hidden className="absolute left-[-10000px] top-auto h-px w-px overflow-hidden">
            <label htmlFor="af-hp">Leave this empty</label>
            <input id="af-hp" name="hp_extra" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
          </div>

          <div className="space-y-1.5">
            <label className="flex items-start gap-3 text-sm text-[var(--text-2)]">
              <input id="af-consent" type="checkbox" name="consent" className="mt-1 h-4 w-4 shrink-0 accent-[var(--blue-2)]" {...errorProps("consent", "af-consent")} />
              <span>
                I agree that TechsBridge may store my details and resume to review my application. They are only
                seen by our hiring team and never shared or sold.
              </span>
            </label>
            {errors.consent && (
              <p id="af-consent-error" className="text-xs text-red-400">
                {errors.consent}
              </p>
            )}
          </div>

          {message && status !== "submitting" && (
            <p role="alert" className="rounded-xl border border-red-400/40 bg-red-400/5 px-4 py-3 text-sm text-red-400">
              {message}
            </p>
          )}

          <div className="flex flex-col-reverse items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-2 text-xs text-[var(--text-3)]">
              <ShieldCheck size={15} className="text-[var(--blue-2)]" />
              Your resume is stored privately and only our hiring team can open it.
            </p>
            <button
              type="submit"
              disabled={status === "submitting"}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[2px] bg-gradient-to-r from-[var(--blue-1)] to-[var(--blue-2)] px-7 py-3 text-sm font-semibold text-white shadow-[0_14px_34px_-12px_var(--glow)] transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {status === "submitting" ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Sending application
                </>
              ) : (
                "Submit application"
              )}
            </button>
          </div>
        </motion.form>
      )}
    </AnimatePresence>
  );
}
