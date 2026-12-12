import { HeartHandshake, Lightbulb, Rocket, Users } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";

const values = [
  {
    icon: Rocket,
    title: "Ship real work",
    description: "Interns work on live client projects, not practice tasks. What you build goes out into the world.",
  },
  {
    icon: Users,
    title: "Learn from builders",
    description: "Get your work reviewed by people who build websites, apps and AI products every day.",
  },
  {
    icon: Lightbulb,
    title: "Ideas over titles",
    description: "Good ideas win, whoever they come from. We expect you to ask questions and suggest better ways.",
  },
  {
    icon: HeartHandshake,
    title: "Flexible and fair",
    description: "Work from New Delhi or remotely, around your classes. Do good work and we'll write you a strong reference.",
  },
];

export function CultureSection() {
  return (
    <section id="culture" className="bg-[var(--bg-soft)] py-[118px]">
      <Container>
        <SectionHeading
          eyebrow="Life at TechsBridge"
          title="A small team that moves fast"
          description="We're a young studio, so every person matters. Here's what you can expect when you join."
        />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {values.map(({ icon: Icon, title, description }, i) => (
            <Reveal key={title} delay={(i % 4) * 0.08} className="h-full">
              <div className="h-full rounded-[22px] border border-[var(--border)] bg-[var(--surface-3)] p-7">
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--blue-1)]/15 to-[var(--blue-2)]/15 text-[var(--blue-2)]">
                  <Icon size={22} strokeWidth={1.8} />
                </div>
                <h3 className="font-heading text-base font-semibold text-[var(--text-1)]">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-2)]">{description}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
