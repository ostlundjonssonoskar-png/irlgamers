import { parseHttpUrl, isBlockedMediaHost } from "@/lib/urls";
import type { FilmInput } from "@/lib/films";

export type FilmFormState = {
  error?: string;
};

function readString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export function parseFilmForm(formData: FormData): FilmInput | { error: string } {
  const title = readString(formData, "title");
  const description = readString(formData, "description");
  const yearRaw = readString(formData, "year");
  const genre = readString(formData, "genre");
  const posterUrl = readString(formData, "posterUrl");
  const videoUrl = readString(formData, "videoUrl");
  const year = Number(yearRaw);

  if (title.length < 1 || title.length > 200) {
    return { error: "Ange en titel på högst 200 tecken." };
  }
  if (description.length > 4000) {
    return { error: "Beskrivningen får vara högst 4000 tecken." };
  }
  if (!Number.isInteger(year) || year < 1888 || year > 2100) {
    return { error: "Ange ett giltigt årtal." };
  }
  if (genre.length < 1 || genre.length > 40) {
    return { error: "Ange en genre." };
  }

  const poster = parseHttpUrl(posterUrl);
  if (!poster) {
    return { error: "Affischens adress måste vara en giltig http- eller https-länk." };
  }

  const video = parseHttpUrl(videoUrl);
  if (!video) {
    return { error: "Videons adress måste vara en giltig http- eller https-länk." };
  }
  if (isBlockedMediaHost(video)) {
    return {
      error:
        "Länkar från streamingtjänster och andra filmsajter är inte tillåtna. Använd en egen videofil eller en direkt MP4-, WebM- eller HLS-adress.",
    };
  }

  return {
    title,
    description,
    year,
    genre,
    posterUrl: poster.toString(),
    videoUrl: video.toString(),
  };
}
