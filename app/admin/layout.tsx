import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | TechsBridge Admin" },
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <main className="min-h-screen bg-[var(--bg-soft)] pb-24 pt-[76px]">{children}</main>;
}
