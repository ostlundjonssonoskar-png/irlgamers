"use client";

import { useEffect, useRef, useState } from "react";

type LivePlayerProps = {
  src: string | null;
  live: boolean;
};

type OrientableScreen = ScreenOrientation & {
  lock?: (orientation: "landscape") => Promise<void>;
};

export function LivePlayer({ src, live }: LivePlayerProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");
  const [fullscreen, setFullscreen] = useState(false);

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
      setError("");
      const Hls = (await import("hls.js")).default;
      if (cancelled) {
        return;
      }
      video.muted = true;
      if (Hls.isSupported()) {
        const instance = new Hls({
          enableWorker: true,
          lowLatencyMode: true,
          xhrSetup(xhr) {
            xhr.withCredentials = false;
          },
        });
        hls = instance;
        instance.loadSource(src);
        instance.attachMedia(video);
        instance.on(Hls.Events.MANIFEST_PARSED, () => {
          void video.play().catch(() => undefined);
        });
        instance.on(Hls.Events.ERROR, (_event, data) => {
          if (data.fatal) {
            setError("Sändningen kunde inte spelas upp.");
          }
        });
        await video.play().catch(() => undefined);
        return;
      }
      if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = src;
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

  useEffect(() => {
    function syncFullscreen() {
      setFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => document.removeEventListener("fullscreenchange", syncFullscreen);
  }, []);

  async function toggleFullscreen() {
    const frame = frameRef.current;
    const video = videoRef.current;
    if (!frame || !video) {
      return;
    }
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        screen.orientation?.unlock?.();
        return;
      }
      if (frame.requestFullscreen) {
        await frame.requestFullscreen();
      } else if ("webkitEnterFullscreen" in video) {
        (video as HTMLVideoElement & { webkitEnterFullscreen: () => void }).webkitEnterFullscreen();
      }
      const orientation = screen.orientation as OrientableScreen | undefined;
      await orientation?.lock?.("landscape").catch(() => undefined);
    } catch {
      setError("Helskärm kunde inte startas.");
    }
  }

  if (!live || !src) {
    return (
      <div className="flex aspect-video items-center justify-center bg-black text-[var(--muted)]">
        Kanalen är offline.
      </div>
    );
  }

  return (
    <div ref={frameRef} className="relative bg-black">
      <video
        ref={videoRef}
        className={fullscreen ? "h-screen w-screen bg-black object-contain" : "aspect-video w-full bg-black"}
        controls
        playsInline
        autoPlay
        muted
      />
      <button
        type="button"
        className="absolute right-3 top-3 rounded-md bg-black/70 px-3 py-1.5 text-xs font-semibold text-white"
        onClick={() => void toggleFullscreen()}
      >
        {fullscreen ? "Stäng helskärm" : "Helskärm"}
      </button>
      {error ? <p className="px-3 py-2 text-sm text-red-300">{error}</p> : null}
    </div>
  );
}
