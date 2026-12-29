"use client";

import { useActionState } from "react";
import { claimAdminAction } from "@/app/actions/auth";

export function ClaimAdminForm() {
  const [state, formAction, pending] = useActionState(claimAdminAction, {});

  return (
    <form action={formAction} className="space-y-4">
      <label className="block space-y-1.5">
        <span className="text-sm text-zinc-300">Installationskod</span>
        <input
          name="code"
          type="password"
          autoComplete="off"
          required
          className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-white outline-none transition focus:border-amber-300/60"
        />
      </label>
      {state.error ? (
        <p className="rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
          {state.error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded-xl bg-amber-400 px-4 py-2.5 font-semibold text-black transition hover:bg-amber-300 disabled:opacity-60"
      >
        {pending ? "Vänta…" : "Bli administratör"}
      </button>
    </form>
  );
}
