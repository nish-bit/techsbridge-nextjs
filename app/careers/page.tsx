import type { Metadata } from "next";
import { Careers } from "@/components/sections/Careers";
export const metadata: Metadata = {
  title: "Careers",
  description: "Open roles at TechsBridge. Apply through each job's LinkedIn post.",
  alternates: { canonical: "/careers" },
};
export default function CareersPage() { return <main className="pt-[76px]"><Careers /></main>; }
