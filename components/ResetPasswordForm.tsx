"use client";

import { useActionState } from "react";
import type { AuthFormState } from "@/app/actions/auth";

type ResetPasswordFormProps = {
  action: (state: AuthFormState, formData: FormData) => Promise<AuthFormState>;
  token: string;
  email: string;
};

export function ResetPasswordForm({
  action,
  token,
  email,
}: ResetPasswordFormProps) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <label className="block space-y-1.5">
        <span className="text-sm text-[var(--soft)]">E-post</span>
        <input
          name="username"
          type="email"
          autoComplete="username"
          value={email}
          readOnly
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
      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending ? "Vänta…" : "Spara nytt lösenord"}
      </button>
    </form>
  );
}
