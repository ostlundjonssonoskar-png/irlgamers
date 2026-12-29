"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useStreamState } from "@/components/stream/StreamProvider";
import { detailHref, type StreamEpisode, type StreamTitle } from "@/lib/stream/catalog";
import { getProgressForTitle } from "@/lib/stream/storage";

type StreamPlayerProps = {
  title: StreamTitle;
  episode?: StreamEpisode;
  src: string;
};

export function StreamPlayer({ title, episode, src }: StreamPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { rememberProgress } = useStreamState();
  const [error, setError] = useState<string | null>(null);
  const heading = episode
    ? `${title.title} · S${episode.season}A${episode.episode} ${episode.title}`
    : title.title;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    const saved = getProgressForTitle(title.id);
    const sameEpisode = !episode || saved?.episodeId === episode.id;
    if (saved && sameEpisode && saved.position > 1 && saved.position < saved.duration - 1) {
      const apply = () => {
        video.currentTime = saved.position;
      };
      if (video.readyState >= 1) {
        apply();
      } else {
        video.addEventListener("loadedmetadata", apply, { once: true });
      }
    }

    let lastSaved = 0;
    const persist = () => {
      if (!video.duration || Number.isNaN(video.duration)) {
        return;
      }
      const now = Date.now();
      if (now - lastSaved < 1500 && !video.paused && !video.ended) {
        return;
      }
      lastSaved = now;
      rememberProgress({
        titleId: title.id,
        episodeId: episode?.id,
        position: video.ended ? video.duration : video.currentTime,
        duration: video.duration,
        updatedAt: now,
      });
    };

    video.addEventListener("timeupdate", persist);
    video.addEventListener("pause", persist);
    video.addEventListener("ended", persist);

    return () => {
      persist();
      video.removeEventListener("timeupdate", persist);
      video.removeEventListener("pause", persist);
      video.removeEventListener("ended", persist);
    };
  }, [episode, rememberProgress, src, title.id]);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-6 sm:px-6">
      <Link href={detailHref(title)} className="text-sm text-[var(--lime)] hover:underline">
        ← Tillbaka till {title.title}
      </Link>
      <div>
        <p className="font-[family-name:var(--font-oswald)] text-sm uppercase tracking-[0.24em] text-[var(--lime)]">
          {title.genre}
        </p>
        <h1 className="mt-1 font-[family-name:var(--font-oswald)] text-[clamp(1.55rem,7vw,3rem)] font-semibold uppercase leading-none">
          {heading}
        </h1>
      </div>
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-black">
        <video
          ref={videoRef}
          className="aspect-video w-full bg-black"
          controls
          playsInline
          preload="metadata"
          poster={title.heroUrl}
          title={heading}
          onError={() => setError("Kunde inte spela upp exempelvideon.")}
        >
          <source src={src} type="video/mp4" />
          Din webbläsare stöder inte videouppspelning.
        </video>
      </div>
      {error ? <p className="text-sm text-[var(--lime)]">{error}</p> : null}
      <p className="text-sm text-zinc-500">
        Uppspelningen sparas lokalt i webbläsaren, så du kan fortsätta där du slutade.
      </p>
    </main>
  );
}
