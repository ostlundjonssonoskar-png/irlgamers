"use server";

import { revalidatePath } from "next/cache";
import { getSessionUser } from "@/lib/auth";
import { hasDatabaseUrl } from "@/lib/db";
import { getFilm } from "@/lib/films";
import { toggleFavorite } from "@/lib/library";

export async function toggleFavoriteAction(filmId: string): Promise<void> {
  if (!hasDatabaseUrl()) {
    return;
  }
  const user = await getSessionUser();
  if (!user || !/^\d+$/.test(filmId)) {
    return;
  }
  const film = await getFilm(filmId);
  if (!film) {
    return;
  }
  await toggleFavorite(user.id, filmId);
  revalidatePath("/");
  revalidatePath(`/film/${filmId}`);
}
