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
        <span className="text-sm text-zinc-300">Reklam-URL (video eller bild)</span>
        <input
          name="adUrl"
          type="url"
          defaultValue={currentUrl}
          placeholder="https://"
          className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-white outline-none focus:border-amber-300/60"
        />
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm text-zinc-300">Typ</span>
        <select
          name="adKind"
          defaultValue={currentKind}
          className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-white outline-none focus:border-amber-300/60"
        >
          <option value="video">Video</option>
          <option value="image">Bild</option>
        </select>
      </label>
      <p className="text-sm text-zinc-500">
        Lämna adressen tom och spara för att ta bort reklamen. Då hoppar
        720p-planen över pausen.
      </p>
      {state.error ? (
        <p className="rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p className="text-sm text-amber-100">{state.success}</p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded-xl bg-amber-400 px-4 py-2.5 font-semibold text-black hover:bg-amber-300 disabled:opacity-60"
      >
        {pending ? "Sparar…" : "Spara reklam"}
      </button>
    </form>
  );
}
