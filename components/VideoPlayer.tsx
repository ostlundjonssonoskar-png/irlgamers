"use client";

import { useEffect, useRef, useState } from "react";
import { isHlsUrl } from "@/lib/urls";

type VideoPlayerProps = {
  src: string;
  title: string;
  poster?: string;
};

export function VideoPlayer({ src, title, poster }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);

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

      if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = src;
        return;
      }

      const { default: Hls } = await import("hls.js");
      if (cancelled) {
        return;
      }
      if (!Hls.isSupported()) {
        setError("Din webbläsare kan inte spela upp HLS-video.");
        return;
      }

      const instance = new Hls();
      hls = instance;
      instance.loadSource(src);
      instance.attachMedia(video);
      instance.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          setError("Kunde inte spela upp videon. Kontrollera att länken fungerar.");
        }
      });
    }

    void attach();

    return () => {
      cancelled = true;
      hls?.destroy();
      video.removeAttribute("src");
      video.load();
    };
  }, [src]);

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
        <p className="border-t border-white/10 px-4 py-3 text-sm text-amber-200">{error}</p>
      ) : null}
    </div>
  );
}
