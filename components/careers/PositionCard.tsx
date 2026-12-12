import Link from "next/link";
import { ArrowRight, CalendarClock, Clock, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Reveal } from "@/components/ui/Reveal";
import { formatDeadline, isPositionOpen, type Position } from "@/lib/careers/positions";

export function PositionCard({ position, index }: { position: Position; index: number }) {
  const open = isPositionOpen(position);
  return (
    <Reveal delay={(index % 3) * 0.08} className="h-full">
      <article className="group flex h-full flex-col rounded-[22px] border border-[var(--border)] bg-[var(--surface-3)] p-7 backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:border-[var(--blue-2)]/50 hover:shadow-[0_24px_60px_-30px_var(--glow)]">
        <div className="flex flex-wrap gap-2">
          <Badge>{position.type}</Badge>
          <Badge>
            <MapPin size={13} className="mr-1.5 text-[var(--blue-2)]" />
            {position.location}
          </Badge>
          <Badge>
            <Clock size={13} className="mr-1.5 text-[var(--blue-2)]" />
            {position.duration}
          </Badge>
        </div>
        <h3 className="mt-5 font-heading text-xl font-semibold text-[var(--text-1)]">{position.title}</h3>
        <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-2)]">{position.summary}</p>

        <div className="mt-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-3)]">Skills</p>
          <ul className="mt-2.5 flex flex-wrap gap-1.5">
            {position.skills.map((skill) => (
              <li
                key={skill}
                className="rounded-md bg-gradient-to-br from-[var(--blue-1)]/10 to-[var(--blue-2)]/10 px-2.5 py-1 text-xs font-medium text-[var(--blue-2)]"
              >
                {skill}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-3)]">You&apos;ll</p>
          <ul className="mt-2 space-y-1.5 text-sm text-[var(--text-2)]">
            {position.responsibilities.slice(0, 3).map((item) => (
              <li key={item} className="flex gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--blue-2)]" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-3)]">Who can apply</p>
          <p className="mt-2 text-sm text-[var(--text-2)]">{position.eligibility[0]}</p>
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-7">
          <span className="flex items-center gap-1.5 text-xs text-[var(--text-3)]">
            <CalendarClock size={14} className="text-[var(--blue-2)]" />
            {open ? `Apply by ${formatDeadline(position)}` : "Applications closed"}
          </span>
          <Link
            href={`/careers/${position.slug}${open ? "#apply" : ""}`}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[2px] bg-gradient-to-r from-[var(--blue-1)] to-[var(--blue-2)] px-5 py-2.5 text-[13px] font-semibold text-white shadow-[0_14px_34px_-12px_var(--glow)] transition-transform hover:-translate-y-0.5"
            aria-label={open ? `Apply now for ${position.title}` : `View ${position.title}`}
          >
            {open ? "Apply Now" : "View role"} <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </article>
    </Reveal>
  );
}
