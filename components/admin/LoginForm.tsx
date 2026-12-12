"use client";

import { useActionState } from "react";
import { Loader2, Lock } from "lucide-react";
import { signInAction, type FormState } from "@/app/admin/actions";

const inputClass =
  "w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-sm text-[var(--text-1)] outline-none transition-colors focus:border-[var(--blue-2)] placeholder:text-[var(--text-3)]";

export function LoginForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(signInAction, {});
  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="next" value={next} />
      <div className="space-y-1.5">
        <label htmlFor="admin-email" className="text-sm font-medium text-[var(--text-2)]">
          Email
        </label>
        <input id="admin-email" name="email" type="email" autoComplete="username" required className={inputClass} />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="admin-password" className="text-sm font-medium text-[var(--text-2)]">
          Password
        </label>
        <input id="admin-password" name="password" type="password" autoComplete="current-password" required className={inputClass} />
      </div>
      {state.error && (
        <p role="alert" className="rounded-xl border border-red-400/40 bg-red-400/5 px-4 py-3 text-sm text-red-400">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[2px] bg-gradient-to-r from-[var(--blue-1)] to-[var(--blue-2)] px-7 py-3 text-sm font-semibold text-white disabled:opacity-70"
      >
        {pending ? <Loader2 size={16} className="animate-spin" /> : <Lock size={15} />}
        Sign in
      </button>
    </form>
  );
}
