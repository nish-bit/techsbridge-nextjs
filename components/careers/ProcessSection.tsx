import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";

const steps = [
  { title: "Apply online", description: "Pick a role, fill in the form and upload your resume as a PDF. It takes about 5 minutes." },
  { title: "Application review", description: "We read every application and look at your projects, links and answers." },
  { title: "Short call or task", description: "Shortlisted candidates get a short call, or a small task that matches the role." },
  { title: "Offer", description: "If it's a match, we email you an offer with the start date and next steps." },
];

export function ProcessSection() {
  return (
    <section id="how-to-apply" className="py-[118px]">
      <Container>
        <SectionHeading
          eyebrow="Application Process"
          title="How hiring works"
          description="Four simple steps. We email you at every stage, so you always know where you stand."
        />
        <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, i) => (
            <Reveal key={step.title} delay={(i % 4) * 0.08} className="h-full">
              <li className="relative h-full rounded-[22px] border border-[var(--border)] bg-[var(--surface-3)] p-7">
                <span className="font-heading text-3xl font-bold text-[var(--blue-2)]/60">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-3 font-heading text-base font-semibold text-[var(--text-1)]">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-2)]">{step.description}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </Container>
    </section>
  );
}
