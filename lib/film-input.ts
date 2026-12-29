import { parseHttpUrl, isBlockedMediaHost } from "@/lib/urls";
import type { FilmInput } from "@/lib/films";

export type FilmFormState = {
  error?: string;
};

function readString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function parseOptionalVideoUrl(
  value: string,
  label: string,
): string | null | { error: string } {
  if (!value) {
    return null;
  }
  const parsed = parseHttpUrl(value);
  if (!parsed) {
    return { error: `${label} måste vara en giltig http- eller https-länk.` };
  }
  if (isBlockedMediaHost(parsed)) {
    return {
      error:
        "Länkar från streamingtjänster och andra filmsajter är inte tillåtna. Använd en egen videofil eller en direkt MP4-, WebM- eller HLS-adress.",
    };
  }
  return parsed.toString();
}

export function parseFilmForm(formData: FormData): FilmInput | { error: string } {
  const title = readString(formData, "title");
  const description = readString(formData, "description");
  const yearRaw = readString(formData, "year");
  const genre = readString(formData, "genre");
  const posterUrl = readString(formData, "posterUrl");
  const videoUrl = readString(formData, "videoUrl");
  const videoUrl720 = readString(formData, "videoUrl720");
  const videoUrl1080 = readString(formData, "videoUrl1080");
  const videoUrl4k = readString(formData, "videoUrl4k");
  const backdropUrl = readString(formData, "backdropUrl");
  const isFeatured = formData.get("isFeatured") === "on";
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

  const parsed720 = parseOptionalVideoUrl(videoUrl720, "720p-källan");
  if (parsed720 && typeof parsed720 === "object") {
    return parsed720;
  }
  const parsed1080 = parseOptionalVideoUrl(videoUrl1080, "1080p-källan");
  if (parsed1080 && typeof parsed1080 === "object") {
    return parsed1080;
  }
  const parsed4k = parseOptionalVideoUrl(videoUrl4k, "4K-källan");
  if (parsed4k && typeof parsed4k === "object") {
    return parsed4k;
  }

  let parsedBackdrop: string | null = null;
  if (backdropUrl) {
    const backdrop = parseHttpUrl(backdropUrl);
    if (!backdrop) {
      return { error: "Bakgrundsbildens adress måste vara en giltig http- eller https-länk." };
    }
    parsedBackdrop = backdrop.toString();
  }

  return {
    title,
    description,
    year,
    genre,
    posterUrl: poster.toString(),
    backdropUrl: parsedBackdrop,
    isFeatured,
    videoUrl: video.toString(),
    videoUrl720: parsed720,
    videoUrl1080: parsed1080,
    videoUrl4k: parsed4k,
  };
}
