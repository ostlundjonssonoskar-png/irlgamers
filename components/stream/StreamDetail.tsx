"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useStreamState } from "@/components/stream/StreamProvider";
import {
  getDefaultEpisode,
  watchHref,
  type StreamTitle,
} from "@/lib/stream/catalog";
import { getProgressForTitle } from "@/lib/stream/storage";

export function StreamDetail({ title }: { title: StreamTitle }) {
  const { isFavorite, toggleFavorite, progress } = useStreamState();
  const favorite = isFavorite(title.id);
  const saved = progress.find((item) => item.titleId === title.id) ?? getProgressForTitle(title.id);
  const seasons = title.seasons ?? [];
  const [season, setSeason] = useState(seasons[0]?.season ?? 1);
  const currentSeason = seasons.find((item) => item.season === season) ?? seasons[0];
  const playEpisodeId = saved?.episodeId ?? getDefaultEpisode(title)?.id;
  const playLabel =
    title.kind === "serie"
      ? saved
        ? "Fortsätt titta"
        : "Spela serien"
      : saved
        ? "Fortsätt titta"
        : "Spela filmen";

  const meta = useMemo(() => {
    const kindLabel = title.kind === "serie" ? "Serie" : "Film";
    return `${kindLabel} · ${title.genre} · ${title.year}`;
  }, [title]);

  return (
    <main>
      <section className="relative min-h-[52vh] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={title.heroUrl}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#070707] via-[#070707]/55 to-black/25" />
        <div className="relative flex min-h-[52vh] flex-col justify-end px-4 pb-8 pt-20 sm:px-8">
          <Link href="/film" className="mb-5 text-sm text-[var(--lime)] hover:underline">
            ← Tillbaka till filmer
          </Link>
          <p className="font-[family-name:var(--font-oswald)] text-sm uppercase tracking-[0.28em] text-[var(--lime)]">
            {title.genre}
          </p>
          <h1 className="mt-2 max-w-3xl font-[family-name:var(--font-oswald)] text-[clamp(1.9rem,8.5vw,4.5rem)] font-semibold uppercase leading-[0.9]">
            {title.title}
          </h1>
          <p className="mt-3 text-sm text-zinc-300">{meta}</p>
        </div>
      </section>

      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-8 sm:px-6">
        <p className="max-w-3xl text-base leading-7 text-zinc-300">{title.description}</p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            href={watchHref(title, playEpisodeId)}
            className="inline-flex items-center justify-center rounded-2xl bg-[var(--lime)] px-6 py-3.5 font-semibold text-black hover:bg-[var(--lime-strong)]"
          >
            {playLabel}
          </Link>
          <button
            type="button"
            onClick={() => toggleFavorite(title.id)}
            aria-pressed={favorite}
            className="inline-flex items-center justify-center rounded-2xl border border-white/20 px-6 py-3.5 font-semibold text-white hover:bg-white/5"
          >
            {favorite ? "Sparad i favoriter" : "Lägg till i favoriter"}
          </button>
        </div>

        {title.kind === "serie" && currentSeason ? (
          <section className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {seasons.map((item) => (
                <button
                  key={item.season}
                  type="button"
                  onClick={() => setSeason(item.season)}
                  className={`rounded-full px-4 py-1.5 text-sm ${
                    item.season === currentSeason.season
                      ? "bg-[var(--lime)] font-semibold text-black"
                      : "border border-white/15 text-zinc-200 hover:bg-white/5"
                  }`}
                >
                  Säsong {item.season}
                </button>
              ))}
            </div>
            <ol className="space-y-3">
              {currentSeason.episodes.map((episode) => (
                <li key={episode.id}>
                  <Link
                    href={watchHref(title, episode.id)}
                    className="flex flex-col gap-1 rounded-2xl border border-white/10 bg-white/5 px-4 py-4 hover:border-[var(--lime)]/40 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="text-xs uppercase tracking-wide text-[var(--lime)]">
                        Avsnitt {episode.episode}
                      </p>
                      <h2 className="text-lg font-semibold text-white">{episode.title}</h2>
                      <p className="mt-1 text-sm text-zinc-400">{episode.description}</p>
                    </div>
                    <span className="text-sm text-zinc-500">{episode.durationLabel}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        <p className="text-sm text-zinc-500">
          Det här är en påhittad demotitel med egen grafik och en kort exempelvideo.
          Byt ut katalogen mot egna eller licensierade filmer när ni vill.
        </p>
      </div>
    </main>
  );
}
