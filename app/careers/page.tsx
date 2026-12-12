import type { Metadata } from "next";
import { Careers } from "@/components/sections/Careers";

export const metadata: Metadata = {
  title: "Careers & Internships",
  description:
    "Internships at TechsBridge for sales, web development and app development. Work on real client projects and apply online in minutes.",
  alternates: { canonical: "/careers" },
};

// Re-render hourly so roles close on their deadline without a new deploy.
export const revalidate = 3600;

export default function CareersPage() {
  return (
    <main className="pt-[76px]">
      <Careers />
    </main>
  );
}
