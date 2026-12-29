"use client";

import { upload } from "@vercel/blob/client";
import { useActionState, useEffect, useState } from "react";
import {
  createFilmAction,
  updateFilmAction,
} from "@/app/actions/films";
import { GENRES } from "@/lib/constants";
import type { Film } from "@/lib/films";
import type { FilmFormState } from "@/lib/film-input";

type FilmFormProps = {
  film?: Film;
  blobEnabled: boolean;
};

export function FilmForm({ film, blobEnabled }: FilmFormProps) {
  const action = film ? updateFilmAction : createFilmAction;
  const [state, formAction, pending] = useActionState<FilmFormState, FormData>(
    action,
    {},
  );
  const [posterUrl, setPosterUrl] = useState(film?.posterUrl ?? "");
  const [videoUrl, setVideoUrl] = useState(film?.videoUrl ?? "");
  const [videoUrl720, setVideoUrl720] = useState(film?.videoUrl720 ?? "");
  const [videoUrl1080, setVideoUrl1080] = useState(film?.videoUrl1080 ?? "");
  const [videoUrl4k, setVideoUrl4k] = useState(film?.videoUrl4k ?? "");
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);
  const [uploading, setUploading] = useState<"poster" | "video" | null>(null);

  useEffect(() => {
    setPosterUrl(film?.posterUrl ?? "");
    setVideoUrl(film?.videoUrl ?? "");
    setVideoUrl720(film?.videoUrl720 ?? "");
    setVideoUrl1080(film?.videoUrl1080 ?? "");
    setVideoUrl4k(film?.videoUrl4k ?? "");
  }, [film]);

  async function handleUpload(kind: "poster" | "video", file: File | undefined) {
    if (!file) {
      return;
    }
    setUploading(kind);
    setUploadMessage(null);
    try {
      const blob = await upload(file.name, file, {
        access: "public",
        handleUploadUrl: "/api/blob/upload",
        clientPayload: kind,
        multipart: kind === "video",
      });
      if (kind === "poster") {
        setPosterUrl(blob.url);
      } else {
        setVideoUrl(blob.url);
      }
      setUploadMessage(
        kind === "poster" ? "Affischen är uppladdad." : "Videofilmen är uppladdad.",
      );
    } catch (error) {
      setUploadMessage(
        error instanceof Error
          ? error.message
          : "Uppladdningen misslyckades. Klistra in en URL i stället.",
      );
    } finally {
      setUploading(null);
    }
  }

  return (
    <form action={formAction} className="space-y-4">
      {film ? <input type="hidden" name="id" value={film.id} /> : null}
      <label className="block space-y-1.5">
        <span className="text-sm text-zinc-300">Titel</span>
        <input
          name="title"
          required
          defaultValue={film?.title}
          className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-white outline-none focus:border-amber-300/60"
        />
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm text-zinc-300">Beskrivning</span>
        <textarea
          name="description"
          rows={4}
          defaultValue={film?.description}
          className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-white outline-none focus:border-amber-300/60"
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5">
          <span className="text-sm text-zinc-300">År</span>
          <input
            name="year"
            type="number"
            required
            min={1888}
            max={2100}
            defaultValue={film?.year ?? new Date().getFullYear()}
            className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-white outline-none focus:border-amber-300/60"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm text-zinc-300">Genre</span>
          <input
            name="genre"
            required
            list="genre-list"
            defaultValue={film?.genre}
            className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-white outline-none focus:border-amber-300/60"
          />
          <datalist id="genre-list">
            {GENRES.map((genre) => (
              <option key={genre} value={genre} />
            ))}
          </datalist>
        </label>
      </div>
      <label className="block space-y-1.5">
        <span className="text-sm text-zinc-300">Affisch-URL</span>
        <input
          name="posterUrl"
          type="url"
          required
          value={posterUrl}
          onChange={(event) => setPosterUrl(event.target.value)}
          placeholder="https://"
          className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-white outline-none focus:border-amber-300/60"
        />
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm text-zinc-300">Video-URL (MP4, WebM eller HLS .m3u8)</span>
        <input
          name="videoUrl"
          type="url"
          required
          value={videoUrl}
          onChange={(event) => setVideoUrl(event.target.value)}
          placeholder="https://"
          className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-white outline-none focus:border-amber-300/60"
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block space-y-1.5">
          <span className="text-sm text-zinc-300">720p-källa (valfri)</span>
          <input
            name="videoUrl720"
            type="url"
            value={videoUrl720}
            onChange={(event) => setVideoUrl720(event.target.value)}
            placeholder="https://"
            className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-white outline-none focus:border-amber-300/60"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm text-zinc-300">1080p-källa (valfri)</span>
          <input
            name="videoUrl1080"
            type="url"
            value={videoUrl1080}
            onChange={(event) => setVideoUrl1080(event.target.value)}
            placeholder="https://"
            className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-white outline-none focus:border-amber-300/60"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm text-zinc-300">4K-källa (valfri)</span>
          <input
            name="videoUrl4k"
            type="url"
            value={videoUrl4k}
            onChange={(event) => setVideoUrl4k(event.target.value)}
            placeholder="https://"
            className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-white outline-none focus:border-amber-300/60"
          />
        </label>
      </div>

      {blobEnabled ? (
        <div className="grid gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 sm:grid-cols-2">
          <label className="block space-y-1.5 text-sm text-zinc-300">
            Ladda upp affisch
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              disabled={uploading !== null}
              onChange={(event) =>
                void handleUpload("poster", event.target.files?.[0])
              }
              className="block w-full text-xs text-zinc-400 file:mr-3 file:rounded-lg file:border-0 file:bg-amber-400 file:px-3 file:py-1.5 file:font-semibold file:text-black"
            />
          </label>
          <label className="block space-y-1.5 text-sm text-zinc-300">
            Ladda upp videofil
            <input
              type="file"
              accept="video/mp4,video/webm,video/quicktime,.m3u8"
              disabled={uploading !== null}
              onChange={(event) =>
                void handleUpload("video", event.target.files?.[0])
              }
              className="block w-full text-xs text-zinc-400 file:mr-3 file:rounded-lg file:border-0 file:bg-amber-400 file:px-3 file:py-1.5 file:font-semibold file:text-black"
            />
          </label>
          {uploading ? (
            <p className="sm:col-span-2 text-sm text-amber-200">
              Laddar upp {uploading === "poster" ? "affisch" : "video"}…
            </p>
          ) : null}
        </div>
      ) : (
        <p className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-zinc-400">
          Direktuppladdning är avstängd tills Vercel Blob är kopplat. Klistra in
          en bild- och videoadress i fälten ovan.
        </p>
      )}

      {uploadMessage ? (
        <p className="text-sm text-amber-100">{uploadMessage}</p>
      ) : null}
      {state.error ? (
        <p className="rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
          {state.error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending || uploading !== null}
        className="rounded-xl bg-amber-400 px-4 py-2.5 font-semibold text-black transition hover:bg-amber-300 disabled:opacity-60"
      >
        {pending ? "Sparar…" : film ? "Spara ändringar" : "Lägg till film"}
      </button>
    </form>
  );
}
