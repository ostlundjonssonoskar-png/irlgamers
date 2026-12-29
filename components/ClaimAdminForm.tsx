"use client";

import { useActionState } from "react";
import { claimAdminAction } from "@/app/actions/auth";

export function ClaimAdminForm() {
  const [state, formAction, pending] = useActionState(claimAdminAction, {});

  return (
    <form action={formAction} className="space-y-4">
      <label className="block space-y-1.5">
        <span className="text-sm text-[var(--soft)]">Installationskod</span>
        <input
          name="code"
          type="password"
          autoComplete="off"
          required
          className="field"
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
        className="btn-primary"
      >
        {pending ? "Vänta…" : "Bli administratör"}
      </button>
    </form>
  );
}
