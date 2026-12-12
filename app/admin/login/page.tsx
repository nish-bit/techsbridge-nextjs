import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { LoginForm } from "@/components/admin/LoginForm";
import { SignOutButton } from "@/components/admin/SignOutButton";
import { checkAdmin, safeAdminPath } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Sign in" };

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  const nextPath = safeAdminPath(Array.isArray(next) ? next[0] : next);
  const check = await checkAdmin();
  if (check.status === "admin") redirect(nextPath);

  return (
    <Container className="flex justify-center pt-16">
      <div className="w-full max-w-md rounded-[22px] border border-[var(--border)] bg-[var(--surface-3)] p-8">
        <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--blue-1)]/15 to-[var(--blue-2)]/15 text-[var(--blue-2)]">
          <ShieldCheck size={22} />
        </div>
        <h1 className="font-heading text-2xl font-semibold text-[var(--text-1)]">Hiring dashboard</h1>
        {check.status === "not-configured" ? (
          <p className="mt-3 text-sm text-[var(--text-2)]">
            The admin area isn&apos;t set up yet. Add the Supabase settings described in README-careers.md.
          </p>
        ) : check.status === "not-admin" ? (
          <div className="mt-3 space-y-5">
            <p className="text-sm text-[var(--text-2)]">
              You&apos;re signed in as {check.user.email}, but this account doesn&apos;t have access to the hiring
              dashboard.
            </p>
            <SignOutButton label="Sign out and use another account" />
          </div>
        ) : (
          <>
            <p className="mb-6 mt-2 text-sm text-[var(--text-2)]">Sign in with your TechsBridge admin account.</p>
            <LoginForm next={nextPath} />
          </>
        )}
      </div>
    </Container>
  );
}
