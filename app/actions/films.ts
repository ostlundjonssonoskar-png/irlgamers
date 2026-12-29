"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { hasDatabaseUrl } from "@/lib/db";
import { parseFilmForm, type FilmFormState } from "@/lib/film-input";
import { createFilm, deleteFilm, updateFilm } from "@/lib/films";

async function guardAdmin(): Promise<FilmFormState | null> {
  if (!hasDatabaseUrl()) {
    return { error: "Databasen är inte konfigurerad ännu." };
  }
  try {
    await requireAdmin();
    return null;
  } catch {
    return { error: "Endast administratörer kan ändra filmer." };
  }
}

export async function createFilmAction(
  _prev: FilmFormState,
  formData: FormData,
): Promise<FilmFormState> {
  const denied = await guardAdmin();
  if (denied) {
    return denied;
  }

  const parsed = parseFilmForm(formData);
  if ("error" in parsed) {
    return parsed;
  }

  const film = await createFilm(parsed);
  revalidatePath("/");
  revalidatePath("/admin");
  redirect(`/film/${film.id}`);
}

export async function updateFilmAction(
  _prev: FilmFormState,
  formData: FormData,
): Promise<FilmFormState> {
  const denied = await guardAdmin();
  if (denied) {
    return denied;
  }

  const id = String(formData.get("id") ?? "");
  const parsed = parseFilmForm(formData);
  if ("error" in parsed) {
    return parsed;
  }

  const film = await updateFilm(id, parsed);
  if (!film) {
    return { error: "Filmen kunde inte hittas." };
  }

  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath(`/film/${film.id}`);
  redirect(`/film/${film.id}`);
}

export async function deleteFilmAction(formData: FormData): Promise<void> {
  const denied = await guardAdmin();
  if (denied) {
    redirect("/admin");
  }

  const id = String(formData.get("id") ?? "");
  await deleteFilm(id);
  revalidatePath("/");
  revalidatePath("/admin");
  redirect("/admin");
}
