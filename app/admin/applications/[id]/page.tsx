import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, FileText } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { StatusForm } from "@/components/admin/StatusForm";
import { requireAdmin } from "@/lib/admin/auth";
import { getPosition } from "@/lib/careers/positions";
import { STATUS_LABELS, type ApplicationStatus } from "@/lib/careers/status";
import { APPLICATIONS_TABLE, RESUME_BUCKET } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Application" };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Resume links work for 10 minutes. */
const RESUME_LINK_SECONDS = 600;

type Application = {
  id: string;
  created_at: string;
  updated_at: string;
  position: string;
  full_name: string;
  email: string;
  phone: string;
  college: string;
  degree: string;
  current_year: string;
  skills: string[];
  linkedin_url: string | null;
  github_url: string | null;
  portfolio_url: string | null;
  motivation: string;
  resume_path: string;
  status: ApplicationStatus;
  admin_notes: string | null;
};

type HistoryRow = {
  id: number;
  from_status: ApplicationStatus | null;
  to_status: ApplicationStatus;
  changed_by_email: string | null;
  changed_at: string;
};

const dateTime = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wider text-[var(--text-3)]">{label}</dt>
      <dd className="mt-1 break-words text-sm text-[var(--text-1)]">{children}</dd>
    </div>
  );
}

function ExternalUrl({ url }: { url: string | null }) {
  if (!url || !url.startsWith("https://")) return <span className="text-[var(--text-3)]">Not given</span>;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-[var(--blue-2)] hover:underline">
      {url.replace(/^https:\/\/(www\.)?/, "")} <ExternalLink size={13} />
    </a>
  );
}

export default async function ApplicationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  const { supabase } = await requireAdmin();

  const [{ data: app }, { data: history }] = await Promise.all([
    supabase.from(APPLICATIONS_TABLE).select("*").eq("id", id).maybeSingle<Application>(),
    supabase
      .from("application_status_history")
      .select("id, from_status, to_status, changed_by_email, changed_at")
      .eq("application_id", id)
      .order("changed_at", { ascending: false }),
  ]);
  if (!app) notFound();

  const { data: signed } = await supabase.storage
    .from(RESUME_BUCKET)
    .createSignedUrl(app.resume_path, RESUME_LINK_SECONDS);

  const position = getPosition(app.position);

  return (
    <Container className="pt-10">
      <Link href="/admin/applications" className="inline-flex items-center gap-1.5 text-sm text-[var(--text-3)] hover:text-[var(--text-1)]">
        <ArrowLeft size={15} /> All applications
      </Link>

      <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-[var(--text-1)]">{app.full_name}</h1>
          <p className="mt-1 text-sm text-[var(--text-2)]">
            {position?.title ?? app.position} · applied {dateTime.format(new Date(app.created_at))}
          </p>
        </div>
        <StatusBadge status={app.status} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
        <div className="space-y-6">
          <section className="rounded-[18px] border border-[var(--border)] bg-[var(--surface-3)] p-6">
            <dl className="grid gap-5 sm:grid-cols-2">
              <Detail label="Email">
                <a href={`mailto:${app.email}`} className="text-[var(--blue-2)] hover:underline">{app.email}</a>
              </Detail>
              <Detail label="Phone">
                <a href={`tel:${app.phone.replace(/[^\d+]/g, "")}`} className="text-[var(--blue-2)] hover:underline">{app.phone}</a>
              </Detail>
              <Detail label="College / University">{app.college}</Detail>
              <Detail label="Degree / Course">{app.degree}</Detail>
              <Detail label="Current year">{app.current_year}</Detail>
              <Detail label="Position">{position?.title ?? app.position}</Detail>
              <Detail label="LinkedIn"><ExternalUrl url={app.linkedin_url} /></Detail>
              <Detail label="GitHub"><ExternalUrl url={app.github_url} /></Detail>
              <Detail label="Portfolio"><ExternalUrl url={app.portfolio_url} /></Detail>
              <Detail label="Resume">
                {signed?.signedUrl ? (
                  <a href={signed.signedUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-[var(--blue-2)] hover:underline">
                    <FileText size={15} /> Open resume (PDF)
                  </a>
                ) : (
                  <span className="text-red-400">Couldn&apos;t open the resume. Refresh to try again.</span>
                )}
              </Detail>
            </dl>
            <div className="mt-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-3)]">Skills</p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {app.skills.map((skill) => (
                  <li key={skill} className="rounded-md bg-[var(--surface-2)] px-2.5 py-1 text-xs font-medium text-[var(--text-1)]">
                    {skill}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="rounded-[18px] border border-[var(--border)] bg-[var(--surface-3)] p-6">
            <h2 className="font-heading text-base font-semibold text-[var(--text-1)]">Why do you want to join TechsBridge?</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[var(--text-2)]">{app.motivation}</p>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded-[18px] border border-[var(--border)] bg-[var(--surface-3)] p-6">
            <h2 className="mb-4 font-heading text-base font-semibold text-[var(--text-1)]">Update application</h2>
            <StatusForm id={app.id} status={app.status} notes={app.admin_notes ?? ""} />
          </section>
          <section className="rounded-[18px] border border-[var(--border)] bg-[var(--surface-3)] p-6">
            <h2 className="mb-4 font-heading text-base font-semibold text-[var(--text-1)]">History</h2>
            <ol className="space-y-3 text-sm">
              {((history ?? []) as HistoryRow[]).map((h) => (
                <li key={h.id} className="text-[var(--text-2)]">
                  <span className="font-medium text-[var(--text-1)]">
                    {h.from_status ? `${STATUS_LABELS[h.from_status]} → ` : ""}
                    {STATUS_LABELS[h.to_status]}
                  </span>
                  <div className="text-xs text-[var(--text-3)]">
                    {dateTime.format(new Date(h.changed_at))}
                    {h.changed_by_email ? ` · ${h.changed_by_email}` : ""}
                  </div>
                </li>
              ))}
              <li className="text-[var(--text-2)]">
                <span className="font-medium text-[var(--text-1)]">Applied</span>
                <div className="text-xs text-[var(--text-3)]">{dateTime.format(new Date(app.created_at))}</div>
              </li>
            </ol>
          </section>
        </aside>
      </div>
    </Container>
  );
}
