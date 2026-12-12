"use client";

import { motion } from "framer-motion";
import { ArrowDown, Clock, GraduationCap, MapPin } from "lucide-react";
import { Container } from "@/components/ui/Container";

const highlights = [
  { icon: GraduationCap, label: "Real client projects" },
  { icon: MapPin, label: "New Delhi or remote" },
  { icon: Clock, label: "3-month internships" },
];

export function CareersHero({ openCount }: { openCount: number }) {
  return (
    <section id="careers-hero" className="relative overflow-hidden pb-16 pt-[60px] sm:pb-20 sm:pt-[84px]">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0 h-[420px] w-[820px] -translate-x-1/2 rounded-full bg-gradient-to-br from-[var(--blue-1)]/20 to-[var(--blue-2)]/10 blur-3xl"
      />
      <Container className="relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
          className="mx-auto max-w-3xl text-center"
        >
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-3)] px-4 py-1.5 font-heading text-xs font-semibold uppercase tracking-[0.16em] text-[var(--blue-2)]">
            <span className="h-[7px] w-[7px] animate-pulse rounded-full bg-[var(--blue-2)] shadow-[0_0_10px_var(--glow)]" />
            {openCount > 0 ? `${openCount} internship${openCount === 1 ? "" : "s"} open now` : "Careers at TechsBridge"}
          </div>
          <h1 className="font-heading text-[clamp(2.3rem,3.6vw+0.9rem,3.7rem)] font-bold leading-[1.1] text-[var(--text-1)]">
            Start your career <span className="grad-text">building real products.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-[600px] text-[1.1rem] leading-relaxed text-[var(--text-2)]">
            Join TechsBridge as an intern and work on websites, apps and sales for real clients. You&apos;ll
            learn fast, ship work that matters, and get mentored by people who build every day.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-4">
            <a
              href="#open-positions"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[var(--blue-1)] to-[var(--blue-2)] px-7 py-3.5 text-sm font-semibold text-white shadow-[0_14px_34px_-12px_var(--glow)] transition-transform hover:-translate-y-0.5"
            >
              See open internships <ArrowDown size={16} />
            </a>
            <a
              href="#how-to-apply"
              className="inline-flex items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-3)] px-7 py-3.5 text-sm font-semibold text-[var(--text-1)] backdrop-blur transition-transform hover:-translate-y-0.5 hover:border-[var(--blue-2)]"
            >
              How hiring works
            </a>
          </div>
          <div className="mt-10 flex flex-wrap justify-center gap-x-8 gap-y-3">
            {highlights.map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-2 text-sm text-[var(--text-3)]">
                <Icon size={16} className="text-[var(--blue-2)]" />
                {label}
              </div>
            ))}
          </div>
        </motion.div>
      </Container>
    </section>
  );
}
