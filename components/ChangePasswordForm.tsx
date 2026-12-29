"use client";

import { useActionState } from "react";
import type { AuthFormState } from "@/app/actions/auth";

type ChangePasswordFormProps = {
  action: (state: AuthFormState, formData: FormData) => Promise<AuthFormState>;
  email: string;
};

export function ChangePasswordForm({ action, email }: ChangePasswordFormProps) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="space-y-4">
      <input
        type="email"
        name="username"
        autoComplete="username"
        value={email}
        readOnly
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
      />
      <label className="block space-y-1.5">
        <span className="text-sm text-[var(--soft)]">Nuvarande lösenord</span>
        <input
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          required
          className="field"
        />
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm text-[var(--soft)]">Nytt lösenord</span>
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          className="field"
        />
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm text-[var(--soft)]">Bekräfta nytt lösenord</span>
        <input
          name="confirm"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          className="field"
        />
      </label>
      {state.error ? (
        <p className="rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p className="rounded-xl border border-[var(--lime)]/30 bg-[var(--lime-soft)] px-3 py-2 text-sm text-[var(--paper)]">
          {state.success}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? "Vänta…" : "Spara nytt lösenord"}
      </button>
    </form>
  );
}
