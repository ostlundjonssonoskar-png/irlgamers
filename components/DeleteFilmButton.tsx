"use client";

import { deleteFilmAction } from "@/app/actions/films";

export function DeleteFilmButton({ id, title }: { id: string; title: string }) {
  return (
    <form
      action={deleteFilmAction}
      onSubmit={(event) => {
        if (!window.confirm(`Ta bort filmen “${title}”?`)) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        className="rounded-lg border border-red-400/30 px-3 py-1.5 text-sm text-red-200 transition hover:bg-red-500/10"
      >
        Ta bort
      </button>
    </form>
  );
}
