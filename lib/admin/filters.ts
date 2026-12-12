import { isPositionSlug, type PositionSlug } from "@/lib/careers/positions";
import { isApplicationStatus, type ApplicationStatus } from "@/lib/careers/status";

export const PAGE_SIZE = 25;

export type ListFilters = {
  position: PositionSlug | null;
  status: ApplicationStatus | null;
  q: string;
  page: number;
};

type RawParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

/** Keeps only characters that are safe inside a PostgREST filter value. */
export function cleanSearch(value: string): string {
  return value
    .replace(/[^\p{L}\p{N}@._+\- ]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

export function parseFilters(params: RawParams): ListFilters {
  const position = first(params.position);
  const status = first(params.status);
  const page = Number.parseInt(first(params.page), 10);
  return {
    position: isPositionSlug(position) ? position : null,
    status: isApplicationStatus(status) ? status : null,
    q: cleanSearch(first(params.q)),
    page: Number.isFinite(page) && page > 0 ? Math.min(page, 10_000) : 1,
  };
}

export function filtersToQuery(filters: Partial<ListFilters>): string {
  const params = new URLSearchParams();
  if (filters.position) params.set("position", filters.position);
  if (filters.status) params.set("status", filters.status);
  if (filters.q) params.set("q", filters.q);
  if (filters.page && filters.page > 1) params.set("page", String(filters.page));
  const s = params.toString();
  return s ? `?${s}` : "";
}
