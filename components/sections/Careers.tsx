import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { CareersHero } from "@/components/careers/CareersHero";
import { PositionCard } from "@/components/careers/PositionCard";
import { CultureSection } from "@/components/careers/CultureSection";
import { ProcessSection } from "@/components/careers/ProcessSection";
import { isPositionOpen, positions } from "@/lib/careers/positions";

export function Careers() {
  const openCount = positions.filter((p) => isPositionOpen(p)).length;
  return (
    <>
      <CareersHero openCount={openCount} />
      <section id="open-positions" className="pb-[118px] pt-10">
        <Container>
          <SectionHeading
            eyebrow="Open Positions"
            title="Internships open now"
            description="Choose the role that fits you best. Each one has its own short application form."
          />
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {positions.map((position, i) => (
              <PositionCard key={position.slug} position={position} index={i} />
            ))}
          </div>
        </Container>
      </section>
      <CultureSection />
      <ProcessSection />
    </>
  );
}
