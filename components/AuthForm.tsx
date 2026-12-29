"use client";

import { useActionState } from "react";
import type { AuthFormState } from "@/app/actions/auth";

type AuthFormProps = {
  action: (state: AuthFormState, formData: FormData) => Promise<AuthFormState>;
  submitLabel: string;
  includeConfirm?: boolean;
  nextPath?: string;
};

export function AuthForm({
  action,
  submitLabel,
  includeConfirm = false,
  nextPath,
}: AuthFormProps) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="space-y-4">
      {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}
      <label className="block space-y-1.5">
        <span className="text-sm text-zinc-300">E-post</span>
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-white outline-none ring-amber-300/0 transition focus:border-amber-300/60"
        />
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm text-zinc-300">Lösenord</span>
        <input
          name="password"
          type="password"
          autoComplete={includeConfirm ? "new-password" : "current-password"}
          required
          minLength={includeConfirm ? 8 : 1}
          className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-white outline-none transition focus:border-amber-300/60"
        />
      </label>
      {includeConfirm ? (
        <label className="block space-y-1.5">
          <span className="text-sm text-zinc-300">Bekräfta lösenord</span>
          <input
            name="confirm"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-white outline-none transition focus:border-amber-300/60"
          />
        </label>
      ) : null}
      {state.error ? (
        <p className="rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
          {state.error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-xl bg-amber-400 px-4 py-2.5 font-semibold text-black transition hover:bg-amber-300 disabled:opacity-60"
      >
        {pending ? "Vänta…" : submitLabel}
      </button>
    </form>
  );
}
