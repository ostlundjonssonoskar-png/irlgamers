"use client";

import { useActionState } from "react";
import type { AuthFormState } from "@/app/actions/auth";

type ForgotPasswordFormProps = {
  action: (state: AuthFormState, formData: FormData) => Promise<AuthFormState>;
};

export function ForgotPasswordForm({ action }: ForgotPasswordFormProps) {
  const [state, formAction, pending] = useActionState(action, {});

  if (state.success) {
    return (
      <p className="rounded-xl border border-[var(--lime)]/30 bg-[var(--lime-soft)] px-3 py-2 text-sm text-[var(--paper)]">
        {state.success}
      </p>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <label className="block space-y-1.5">
        <span className="text-sm text-[var(--soft)]">E-post</span>
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          className="field"
        />
      </label>
      {state.error ? (
        <p className="rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
          {state.error}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending ? "Vänta…" : "Skicka återställningslänk"}
      </button>
    </form>
  );
}
