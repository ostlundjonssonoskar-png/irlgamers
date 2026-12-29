"use client";

import { useEffect, useRef, useState } from "react";

type LivePlayerProps = {
  src: string | null;
  live: boolean;
};

export function LivePlayer({ src, live }: LivePlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src || !live) {
      return;
    }

    let hls: { destroy: () => void } | null = null;
    let cancelled = false;

    async function start() {
      if (!video || !src) {
        return;
      }
      if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.crossOrigin = "use-credentials";
        video.src = src;
        await video.play().catch(() => undefined);
        return;
      }
      const Hls = (await import("hls.js")).default;
      if (cancelled) {
        return;
      }
      if (Hls.isSupported()) {
        const instance = new Hls({
          enableWorker: true,
          lowLatencyMode: true,
          xhrSetup(xhr) {
            xhr.withCredentials = true;
          },
        });
        hls = instance;
        instance.loadSource(src);
        instance.attachMedia(video);
        instance.on(Hls.Events.ERROR, (_event, data) => {
          if (data.fatal) {
            setError("Sändningen kunde inte spelas upp.");
          }
        });
        await video.play().catch(() => undefined);
        return;
      }
      setError("Den här enheten kan inte spela upp sändningen.");
    }

    void start();
    return () => {
      cancelled = true;
      hls?.destroy();
    };
  }, [src, live]);

  if (!live || !src) {
    return (
      <div className="flex aspect-video items-center justify-center bg-black text-[var(--muted)]">
        Kanalen är offline.
      </div>
    );
  }

  return (
    <div className="bg-black">
      <video
        ref={videoRef}
        className="aspect-video w-full bg-black"
        controls
        playsInline
        autoPlay
      />
      {error ? <p className="px-3 py-2 text-sm text-red-300">{error}</p> : null}
    </div>
  );
}
