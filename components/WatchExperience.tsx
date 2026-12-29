"use client";

import { useEffect, useState } from "react";
import { VideoPlayer } from "@/components/VideoPlayer";

type WatchExperienceProps = {
  src: string;
  title: string;
  poster?: string;
  maxHeight: number;
  ad: { url: string; kind: "video" | "image" } | null;
  filmId: string;
  startTime?: number;
  autoPlay?: boolean;
};

export function WatchExperience({
  src,
  title,
  poster,
  maxHeight,
  ad,
  filmId,
  startTime = 0,
  autoPlay = false,
}: WatchExperienceProps) {
  const [showAd, setShowAd] = useState(Boolean(ad));
  const [secondsLeft, setSecondsLeft] = useState(8);

  useEffect(() => {
    if (!showAd || !ad || ad.kind !== "image") {
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((value) => {
        if (value <= 1) {
          window.clearInterval(timer);
          setShowAd(false);
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [ad, showAd]);

  if (showAd && ad) {
    return (
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-black">
        <div className="flex items-center justify-between px-4 py-3 text-sm text-[var(--soft)]">
          <span>Reklam</span>
          <button
            type="button"
            onClick={() => setShowAd(false)}
            className="rounded-full border border-white/15 px-3 py-1 text-[var(--paper)] hover:bg-white/5"
          >
            Hoppa över
          </button>
        </div>
        {ad.kind === "image" ? (
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ad.url}
              alt="Reklam"
              className="aspect-video w-full object-contain bg-black"
            />
            <p className="absolute bottom-3 right-3 rounded-full bg-black/70 px-3 py-1 text-xs text-[var(--paper)]">
              Filmen börjar om {secondsLeft} s
            </p>
          </div>
        ) : (
          <video
            className="aspect-video w-full bg-black"
            src={ad.url}
            autoPlay
            playsInline
            controls
            onEnded={() => setShowAd(false)}
          >
            Din webbläsare stöder inte videouppspelning.
          </video>
        )}
      </div>
    );
  }

  return (
    <VideoPlayer
      src={src}
      title={title}
      poster={poster}
      maxHeight={maxHeight}
      filmId={filmId}
      startTime={startTime}
      autoPlay={autoPlay}
    />
  );
}
