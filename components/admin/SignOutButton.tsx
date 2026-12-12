import { LogOut } from "lucide-react";
import { signOutAction } from "@/app/admin/actions";

export function SignOutButton({ label = "Sign out" }: { label?: string }) {
  return (
    <form action={signOutAction}>
      <button
        type="submit"
        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] px-4 py-2 text-xs font-semibold text-[var(--text-2)] transition-colors hover:border-[var(--blue-2)] hover:text-[var(--text-1)]"
      >
        <LogOut size={14} /> {label}
      </button>
    </form>
  );
}
