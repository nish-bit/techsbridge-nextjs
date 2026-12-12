import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SignOutButton } from "@/components/admin/SignOutButton";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { requireAdmin } from "@/lib/admin/auth";
import { PAGE_SIZE, filtersToQuery, parseFilters } from "@/lib/admin/filters";
import { getPosition, positions } from "@/lib/careers/positions";
import { APPLICATION_STATUSES, STATUS_LABELS, type ApplicationStatus } from "@/lib/careers/status";
import { APPLICATIONS_TABLE } from "@/lib/supabase/config";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Applications" };

type Row = {
  id: string;
  created_at: string;
  full_name: string;
  email: string;
  college: string;
  current_year: string;
  position: string;
  status: ApplicationStatus;
};

const dateFormat = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});

const selectClass =
  "rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-sm text-[var(--text-1)] outline-none focus:border-[var(--blue-2)]";

export default async function ApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { supabase, user } = await requireAdmin();
  const filters = parseFilters(await searchParams);
  const from = (filters.page - 1) * PAGE_SIZE;

  let query = supabase
    .from(APPLICATIONS_TABLE)
    .select("id, created_at, full_name, email, college, current_year, position, status", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, from + PAGE_SIZE - 1);
  if (filters.position) query = query.eq("position", filters.position);
  if (filters.status) query = query.eq("status", filters.status);
  if (filters.q) {
    const term = `"%${filters.q}%"`;
    query = query.or(`full_name.ilike.${term},email.ilike.${term},college.ilike.${term}`);
  }

  const countFor = (status: ApplicationStatus) => {
    let q = supabase.from(APPLICATIONS_TABLE).select("id", { count: "exact", head: true }).eq("status", status);
    if (filters.position) q = q.eq("position", filters.position);
    return q;
  };

  const [{ data, count, error }, ...statusCounts] = await Promise.all([
    query,
    ...APPLICATION_STATUSES.map((s) => countFor(s)),
  ]);
  const rows = (data ?? []) as Row[];
  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const totalsByStatus = Object.fromEntries(
    APPLICATION_STATUSES.map((s, i) => [s, statusCounts[i].count ?? 0])
  ) as Record<ApplicationStatus, number>;
  const allCount = APPLICATION_STATUSES.reduce((sum, s) => sum + totalsByStatus[s], 0);

  return (
    <Container className="pt-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-[var(--text-1)]">Internship applications</h1>
          <p className="mt-1 text-sm text-[var(--text-3)]">Signed in as {user.email}</p>
        </div>
        <SignOutButton />
      </div>

      <nav aria-label="Filter by status" className="mt-8 flex flex-wrap gap-2">
        <Link
          href={`/admin/applications${filtersToQuery({ position: filters.position, q: filters.q })}`}
          className={cn(
            "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
            !filters.status ? "border-[var(--blue-2)] text-[var(--blue-2)]" : "border-[var(--border)] text-[var(--text-2)] hover:border-[var(--blue-2)]"
          )}
        >
          All · {allCount}
        </Link>
        {APPLICATION_STATUSES.map((s) => (
          <Link
            key={s}
            href={`/admin/applications${filtersToQuery({ position: filters.position, q: filters.q, status: s })}`}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
              filters.status === s ? "border-[var(--blue-2)] text-[var(--blue-2)]" : "border-[var(--border)] text-[var(--text-2)] hover:border-[var(--blue-2)]"
            )}
          >
            {STATUS_LABELS[s]} · {totalsByStatus[s]}
          </Link>
        ))}
      </nav>

      <form method="get" className="mt-5 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-3)]" />
          <input
            name="q"
            type="search"
            defaultValue={filters.q}
            placeholder="Search name, email or college"
            className={cn(selectClass, "w-full pl-10")}
          />
        </div>
        <select name="position" defaultValue={filters.position ?? ""} className={selectClass} aria-label="Position">
          <option value="">All positions</option>
          {positions.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.title}
            </option>
          ))}
        </select>
        <select name="status" defaultValue={filters.status ?? ""} className={selectClass} aria-label="Status">
          <option value="">All statuses</option>
          {APPLICATION_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        <button type="submit" className="rounded-xl bg-gradient-to-r from-[var(--blue-1)] to-[var(--blue-2)] px-5 py-2.5 text-sm font-semibold text-white">
          Apply filters
        </button>
        {(filters.q || filters.position || filters.status) && (
          <Link href="/admin/applications" className="text-sm text-[var(--text-3)] hover:text-[var(--text-1)]">
            Clear
          </Link>
        )}
      </form>

      <div className="mt-6 overflow-hidden rounded-[18px] border border-[var(--border)] bg-[var(--surface-3)]">
        {error ? (
          <p className="p-8 text-sm text-red-400">Couldn&apos;t load applications. Please refresh the page.</p>
        ) : rows.length === 0 ? (
          <p className="p-8 text-sm text-[var(--text-2)]">No applications match these filters yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-[var(--border)] text-xs uppercase tracking-wider text-[var(--text-3)]">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Applicant</th>
                  <th className="px-5 py-3.5 font-semibold">Position</th>
                  <th className="px-5 py-3.5 font-semibold">College</th>
                  <th className="px-5 py-3.5 font-semibold">Applied</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {rows.map((row) => (
                  <tr key={row.id} className="transition-colors hover:bg-[var(--surface-2)]">
                    <td className="px-5 py-4">
                      <Link href={`/admin/applications/${row.id}`} className="font-semibold text-[var(--text-1)] hover:text-[var(--blue-2)]">
                        {row.full_name}
                      </Link>
                      <div className="text-xs text-[var(--text-3)]">{row.email}</div>
                    </td>
                    <td className="px-5 py-4 text-[var(--text-2)]">{getPosition(row.position)?.title ?? row.position}</td>
                    <td className="px-5 py-4 text-[var(--text-2)]">
                      {row.college}
                      <div className="text-xs text-[var(--text-3)]">{row.current_year}</div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-[var(--text-2)]">{dateFormat.format(new Date(row.created_at))}</td>
                    <td className="px-5 py-4">
                      <StatusBadge status={row.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pages > 1 && (
        <div className="mt-5 flex items-center justify-between text-sm text-[var(--text-2)]">
          <span>
            Page {filters.page} of {pages} · {total} applications
          </span>
          <div className="flex gap-2">
            {filters.page > 1 && (
              <Link href={`/admin/applications${filtersToQuery({ ...filters, page: filters.page - 1 })}`} className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-3.5 py-1.5 hover:border-[var(--blue-2)]">
                <ChevronLeft size={15} /> Previous
              </Link>
            )}
            {filters.page < pages && (
              <Link href={`/admin/applications${filtersToQuery({ ...filters, page: filters.page + 1 })}`} className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-3.5 py-1.5 hover:border-[var(--blue-2)]">
                Next <ChevronRight size={15} />
              </Link>
            )}
          </div>
        </div>
      )}
    </Container>
  );
}
