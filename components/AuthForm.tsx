"use client";

import { useActionState } from "react";
import type { AuthFormState } from "@/app/actions/auth";

type AuthFormProps = {
  action: (state: AuthFormState, formData: FormData) => Promise<AuthFormState>;
  submitLabel: string;
  includeConfirm?: boolean;
  includeUsername?: boolean;
  nextPath?: string;
};

export function AuthForm({
  action,
  submitLabel,
  includeConfirm = false,
  includeUsername = false,
  nextPath,
}: AuthFormProps) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="space-y-4">
      {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}
      {includeUsername ? (
        <label className="block space-y-1.5">
          <span className="text-sm text-[var(--soft)]">Användarnamn</span>
          <input
            name="username"
            autoComplete="username"
            required
            minLength={3}
            maxLength={25}
            className="field"
          />
          <span className="text-xs text-[var(--muted)]">Det här blir din publika kanaladress. E-post visas aldrig.</span>
        </label>
      ) : null}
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
      <label className="block space-y-1.5">
        <span className="text-sm text-[var(--soft)]">Lösenord</span>
        <input
          name="password"
          type="password"
          autoComplete={includeConfirm ? "new-password" : "current-password"}
          required
          minLength={includeConfirm ? 8 : 1}
          className="field"
        />
      </label>
      {includeConfirm ? (
        <label className="block space-y-1.5">
          <span className="text-sm text-[var(--soft)]">Bekräfta lösenord</span>
          <input
            name="confirm"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            className="field"
          />
        </label>
      ) : null}
      {state.error ? (
        <p className="rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
          {state.error}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending ? "Vänta…" : submitLabel}
      </button>
    </form>
  );
}
