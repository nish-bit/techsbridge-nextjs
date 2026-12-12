import { ArrowUpRight, Briefcase, MapPin } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { jobs, type Job } from "@/lib/jobs";

function isLinkedInUrl(url: string) {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === "https:" && (hostname === "linkedin.com" || hostname.endsWith(".linkedin.com"));
  } catch {
    return false;
  }
}

function JobCard({ job, index }: { job: Job; index: number }) {
  const canApply = isLinkedInUrl(job.linkedinUrl);
  return (
    <Reveal delay={(index % 3) * 0.08}>
      <article className="flex h-full flex-col rounded-[22px] border border-[var(--border)] bg-[var(--surface-3)] p-7 backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:border-[var(--blue-2)]/50">
        <div className="flex flex-wrap gap-2">
          <Badge>
            <Briefcase size={13} className="mr-1.5 text-[var(--blue-2)]" />
            {job.type}
          </Badge>
          <Badge>
            <MapPin size={13} className="mr-1.5 text-[var(--blue-2)]" />
            {job.location}
          </Badge>
        </div>
        <h3 className="mt-5 font-heading text-lg font-semibold text-[var(--text-1)]">{job.title}</h3>
        <p className="mt-2.5 flex-1 text-sm leading-relaxed text-[var(--text-2)]">{job.description}</p>
        {canApply && (
          <LinkButton
            href={job.linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            size="sm"
            className="mt-6 w-fit"
            aria-label={`Apply for ${job.title} on LinkedIn`}
          >
            Apply on LinkedIn <ArrowUpRight size={15} />
          </LinkButton>
        )}
      </article>
    </Reveal>
  );
}

export function Careers() {
  return (
    <section id="careers" className="py-[118px]">
      <Container>
        <SectionHeading
          eyebrow="Careers"
          title="Build with TechsBridge"
          description="We're a small studio building websites, web apps and AI products. When we're hiring, every open role is listed here."
        />
        {jobs.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {jobs.map((job, i) => (
              <JobCard key={`${job.title}-${i}`} job={job} index={i} />
            ))}
          </div>
        ) : (
          <Reveal className="mx-auto max-w-xl rounded-[22px] border border-[var(--border)] bg-[var(--surface-3)] p-10 text-center">
            <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--blue-1)]/15 to-[var(--blue-2)]/15 text-[var(--blue-2)]">
              <Briefcase size={22} strokeWidth={1.8} />
            </div>
            <h3 className="font-heading text-lg font-semibold text-[var(--text-1)]">No open roles right now</h3>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-2)]">
              We don&apos;t have any openings at the moment, but we&apos;re always happy to hear from good people.
              Check back soon, or say hello and tell us what you do.
            </p>
            <LinkButton href="/contact" variant="outline" size="sm" className="mt-6">
              Get in touch
            </LinkButton>
          </Reveal>
        )}
      </Container>
    </section>
  );
}
