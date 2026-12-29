"use client";

import { useEffect, useRef, useState } from "react";
import { isHlsUrl } from "@/lib/urls";

type VideoPlayerProps = {
  src: string;
  title: string;
  poster?: string;
  maxHeight?: number;
  filmId?: string;
  startTime?: number;
  autoPlay?: boolean;
};

export function VideoPlayer({
  src,
  title,
  poster,
  maxHeight = 2160,
  filmId,
  startTime = 0,
  autoPlay = false,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const lastSaved = useRef(0);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    let hls: { destroy: () => void } | null = null;
    let cancelled = false;
    setError(null);

    async function attach() {
      if (!video) {
        return;
      }

      if (!isHlsUrl(src)) {
        video.src = src;
        return;
      }

      const { default: Hls } = await import("hls.js");
      if (cancelled) {
        return;
      }

      if (Hls.isSupported()) {
        const instance = new Hls();
        hls = instance;
        instance.loadSource(src);
        instance.attachMedia(video);
        instance.on(Hls.Events.MANIFEST_PARSED, () => {
          const ranked = instance.levels
            .map((level, index) => ({ index, height: level.height || 0 }))
            .sort((a, b) => a.height - b.height);
          const allowed = ranked.filter(
            (level) => level.height === 0 || level.height <= maxHeight,
          );
          const chosen = allowed.at(-1) ?? ranked[0];
          if (chosen) {
            instance.autoLevelCapping = chosen.index;
            if (instance.currentLevel > chosen.index) {
              instance.currentLevel = chosen.index;
            }
          }
        });
        instance.on(Hls.Events.ERROR, (_event, data) => {
          if (data.fatal) {
            setError("Kunde inte spela upp videon. Kontrollera att länken fungerar.");
          }
        });
        return;
      }

      if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = src;
        return;
      }

      setError("Din webbläsare kan inte spela upp HLS-video.");
    }

    void attach();

    const resume = () => {
      if (startTime > 3 && Number.isFinite(video.duration) && startTime < video.duration - 8) {
        video.currentTime = startTime;
      }
      if (autoPlay) {
        void video.play().catch(() => undefined);
      }
    };

    video.addEventListener("loadedmetadata", resume);

    const saveProgress = () => {
      if (!filmId || !Number.isFinite(video.currentTime)) {
        return;
      }
      const now = Date.now();
      if (now - lastSaved.current < 4000 && !video.paused && !video.ended) {
        return;
      }
      lastSaved.current = now;
      void fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filmId,
          positionSeconds: video.currentTime,
          durationSeconds: Number.isFinite(video.duration) ? video.duration : null,
        }),
      });
    };

    video.addEventListener("timeupdate", saveProgress);
    video.addEventListener("pause", saveProgress);
    video.addEventListener("ended", saveProgress);

    return () => {
      cancelled = true;
      saveProgress();
      video.removeEventListener("loadedmetadata", resume);
      video.removeEventListener("timeupdate", saveProgress);
      video.removeEventListener("pause", saveProgress);
      video.removeEventListener("ended", saveProgress);
      hls?.destroy();
      video.removeAttribute("src");
      video.load();
    };
  }, [src, maxHeight, filmId, startTime, autoPlay]);

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-black shadow-[0_20px_80px_rgba(0,0,0,0.45)]">
      <video
        ref={videoRef}
        className="aspect-video w-full bg-black"
        controls
        playsInline
        preload="metadata"
        poster={poster}
        title={title}
      >
        Din webbläsare stöder inte videouppspelning.
      </video>
      {error ? (
        <p className="border-t border-white/10 px-4 py-3 text-sm text-[var(--lime)]">{error}</p>
      ) : null}
    </div>
  );
}
