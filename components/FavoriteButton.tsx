"use client";

import { useState, useTransition } from "react";
import { toggleFavoriteAction } from "@/app/actions/library";

export function FavoriteButton({
  filmId,
  initialFavorite,
}: {
  filmId: string;
  initialFavorite: boolean;
}) {
  const [favorite, setFavorite] = useState(initialFavorite);
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      aria-label={favorite ? "Ta bort från favoriter" : "Lägg till i favoriter"}
      disabled={pending}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        startTransition(async () => {
          setFavorite((value) => !value);
          await toggleFavoriteAction(filmId);
        });
      }}
      className="absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-sm text-[var(--paper)] backdrop-blur-sm"
    >
      {favorite ? "★" : "☆"}
    </button>
  );
}
