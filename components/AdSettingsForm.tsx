"use client";

import { useActionState } from "react";
import { saveAdAction, type AdFormState } from "@/app/actions/ads";

type AdSettingsFormProps = {
  currentUrl: string;
  currentKind: "video" | "image";
};

export function AdSettingsForm({ currentUrl, currentKind }: AdSettingsFormProps) {
  const [state, formAction, pending] = useActionState<AdFormState, FormData>(
    saveAdAction,
    {},
  );

  return (
    <form action={formAction} className="space-y-4">
      <label className="block space-y-1.5">
        <span className="text-sm text-[var(--soft)]">Reklam-URL (video eller bild)</span>
        <input
          name="adUrl"
          type="url"
          defaultValue={currentUrl}
          placeholder="https://"
          className="field"
        />
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm text-[var(--soft)]">Typ</span>
        <select
          name="adKind"
          defaultValue={currentKind}
          className="field"
        >
          <option value="video">Video</option>
          <option value="image">Bild</option>
        </select>
      </label>
      <p className="text-sm text-[var(--muted)]">
        Lämna adressen tom och spara för att ta bort reklamen. Då hoppar
        720p-planen över pausen.
      </p>
      {state.error ? (
        <p className="rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p className="text-sm text-[var(--lime)]">{state.success}</p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="btn-primary"
      >
        {pending ? "Sparar…" : "Spara reklam"}
      </button>
    </form>
  );
}
