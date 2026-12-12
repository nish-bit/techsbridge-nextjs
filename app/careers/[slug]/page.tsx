import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, CalendarClock, CheckCircle2, Clock, MapPin } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Badge } from "@/components/ui/Badge";
import { Reveal } from "@/components/ui/Reveal";
import { ApplicationForm } from "@/components/careers/ApplicationForm";
import { formatDeadline, getPosition, isPositionOpen, positions } from "@/lib/careers/positions";

// Re-render hourly so the form closes on the deadline without a new deploy.
export const revalidate = 3600;
export const dynamicParams = false;

export function generateStaticParams() {
  return positions.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const position = getPosition(slug);
  if (!position) return {};
  return {
    title: `${position.title} Internship`,
    description: position.summary,
    alternates: { canonical: `/careers/${position.slug}` },
  };
}

function isLinkedInUrl(url: string) {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === "https:" && (hostname === "linkedin.com" || hostname.endsWith(".linkedin.com"));
  } catch {
    return false;
  }
}

function DetailList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h2 className="font-heading text-lg font-semibold text-[var(--text-1)]">{title}</h2>
      <ul className="mt-4 space-y-2.5">
        {items.map((item) => (
          <li key={item} className="flex gap-3 text-sm leading-relaxed text-[var(--text-2)]">
            <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[var(--blue-2)]" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default async function PositionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const position = getPosition(slug);
  if (!position) notFound();
  const open = isPositionOpen(position);

  const jobPostingJsonLd = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: `${position.title}`,
    description: position.description,
    employmentType: "INTERN",
    datePosted: "2026-12-12",
    validThrough: `${position.deadline}T23:59:59+05:30`,
    hiringOrganization: { "@type": "Organization", name: "TechsBridge", sameAs: "https://techsbridge.in" },
    jobLocation: { "@type": "Place", address: { "@type": "PostalAddress", addressLocality: "New Delhi", addressCountry: "IN" } },
    jobLocationType: "TELECOMMUTE",
    applicantLocationRequirements: { "@type": "Country", name: "India" },
  };

  return (
    <main className="pt-[76px]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jobPostingJsonLd).replace(/</g, "\\u003c") }}
      />
      <section className="pb-12 pt-12 sm:pt-16">
        <Container>
          <Link href="/careers" className="inline-flex items-center gap-1.5 text-sm text-[var(--text-3)] transition-colors hover:text-[var(--text-1)]">
            <ArrowLeft size={15} /> All internships
          </Link>
          <Reveal>
            <div className="mt-6 flex flex-wrap gap-2">
              <Badge>{position.type}</Badge>
              <Badge>
                <MapPin size={13} className="mr-1.5 text-[var(--blue-2)]" />
                {position.location}
              </Badge>
              <Badge>
                <Clock size={13} className="mr-1.5 text-[var(--blue-2)]" />
                {position.duration}
              </Badge>
              <Badge className={open ? "" : "border-rose-400/40 text-rose-500"}>
                <CalendarClock size={13} className="mr-1.5 text-[var(--blue-2)]" />
                {open ? `Apply by ${formatDeadline(position)}` : "Applications closed"}
              </Badge>
            </div>
            <h1 className="mt-5 font-heading text-[clamp(2rem,3vw+1rem,3rem)] font-bold leading-tight text-[var(--text-1)]">
              {position.title}
            </h1>
            <p className="mt-4 max-w-3xl text-[1.05rem] leading-relaxed text-[var(--text-2)]">{position.description}</p>
            {position.linkedinUrl && isLinkedInUrl(position.linkedinUrl) && (
              <a
                href={position.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--blue-2)] hover:underline"
              >
                See this role on LinkedIn <ArrowUpRight size={15} />
              </a>
            )}
          </Reveal>
        </Container>
      </section>

      <section className="pb-[118px]">
        <Container className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr]">
          <Reveal className="lg:sticky lg:top-[100px] lg:self-start">
            <div className="space-y-9 rounded-[22px] border border-[var(--border)] bg-[var(--surface-3)] p-7">
              <div>
                <h2 className="font-heading text-lg font-semibold text-[var(--text-1)]">Skills we&apos;re looking for</h2>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {position.skills.map((skill) => (
                    <li key={skill} className="rounded-md bg-gradient-to-br from-[var(--blue-1)]/10 to-[var(--blue-2)]/10 px-2.5 py-1 text-xs font-medium text-[var(--blue-2)]">
                      {skill}
                    </li>
                  ))}
                </ul>
              </div>
              <DetailList title="What you'll do" items={position.responsibilities} />
              <DetailList title="Who can apply" items={position.eligibility} />
            </div>
          </Reveal>

          <div id="apply" className="scroll-mt-[96px]">
            <h2 className="mb-2 font-heading text-2xl font-semibold text-[var(--text-1)]">Apply for this internship</h2>
            {open ? (
              <>
                <p className="mb-6 text-sm text-[var(--text-2)]">
                  It takes about 5 minutes. You&apos;ll get a confirmation email once we receive it.
                </p>
                <ApplicationForm defaultPosition={position.slug} />
              </>
            ) : (
              <div className="rounded-[22px] border border-[var(--border)] bg-[var(--surface-3)] p-8 text-sm text-[var(--text-2)]">
                Applications for this role closed on {formatDeadline(position)}. Take a look at our{" "}
                <Link href="/careers" className="font-semibold text-[var(--blue-2)] hover:underline">
                  other internships
                </Link>
                , or check back soon.
              </div>
            )}
          </div>
        </Container>
      </section>
    </main>
  );
}
