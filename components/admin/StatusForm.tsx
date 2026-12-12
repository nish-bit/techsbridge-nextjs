"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { updateApplicationAction, type FormState } from "@/app/admin/actions";
import { APPLICATION_STATUSES, STATUS_LABELS, type ApplicationStatus } from "@/lib/careers/status";

const fieldClass =
  "w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-sm text-[var(--text-1)] outline-none focus:border-[var(--blue-2)]";

export function StatusForm({
  id,
  status,
  notes,
}: {
  id: string;
  status: ApplicationStatus;
  notes: string;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(updateApplicationAction, {});
  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="id" value={id} />
      <div className="space-y-1.5">
        <label htmlFor="status" className="text-sm font-medium text-[var(--text-2)]">
          Status
        </label>
        <select id="status" name="status" defaultValue={status} className={fieldClass}>
          {APPLICATION_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="notes" className="text-sm font-medium text-[var(--text-2)]">
          Private notes
        </label>
        <textarea id="notes" name="notes" rows={5} maxLength={4000} defaultValue={notes} placeholder="Only admins can see these notes." className={fieldClass} />
      </div>
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-[var(--blue-1)] to-[var(--blue-2)] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-70"
        >
          {pending && <Loader2 size={15} className="animate-spin" />} Save
        </button>
        {state.error && <p role="alert" className="text-sm text-red-400">{state.error}</p>}
        {state.success && !pending && <p role="status" className="text-sm text-emerald-500">{state.success}</p>}
      </div>
    </form>
  );
}
