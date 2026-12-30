"use client";

import { useEffect, useRef, useState } from "react";
import { Room, RoomEvent, Track, type RemoteTrack } from "livekit-client";

type LivePlayerProps = {
  slug: string;
  live: boolean;
};

type TokenResponse = {
  url?: string;
  token?: string;
  error?: string;
};

function playbackError(error: unknown, fallback?: string): string {
  const text = error instanceof Error ? error.message.toLowerCase() : "";
  if (fallback) {
    return fallback;
  }
  if (text.includes("quota") || text.includes("limit") || text.includes("429")) {
    return "LiveKit-kvoten är slut. Försök igen senare.";
  }
  return "Sändningen kunde inte spelas upp.";
}

export function LivePlayer({ slug, live }: LivePlayerProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const roomRef = useRef<Room | null>(null);
  const [error, setError] = useState("");
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !live) {
      return;
    }

    let cancelled = false;
    const room = new Room({ adaptiveStream: true, dynacast: true });
    roomRef.current = room;

    function attach(track: RemoteTrack) {
      if (!video || (track.kind !== Track.Kind.Video && track.kind !== Track.Kind.Audio)) {
        return;
      }
      track.attach(video);
    }

    room.on(RoomEvent.TrackSubscribed, (track) => attach(track));
    room.on(RoomEvent.Disconnected, () => {
      if (!cancelled) {
        setError("Sändningen avbröts.");
      }
    });

    async function start() {
      setError("");
      try {
        const response = await fetch("/api/livekit/token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slug, role: "subscribe" }),
        });
        const data = (await response.json().catch(() => null)) as TokenResponse | null;
        if (!response.ok || !data?.url || !data.token) {
          setError(playbackError(null, data?.error ?? "Sändningen kunde inte spelas upp."));
          return;
        }
        await room.connect(data.url, data.token);
        if (cancelled) {
          await room.disconnect();
          return;
        }
        room.remoteParticipants.forEach((participant) => {
          participant.trackPublications.forEach((publication) => {
            if (publication.track) {
              attach(publication.track);
            }
          });
        });
        await video?.play().catch(() => undefined);
      } catch (connectError) {
        if (!cancelled) {
          setError(playbackError(connectError));
        }
      }
    }

    void start();
    return () => {
      cancelled = true;
      room.removeAllListeners();
      void room.disconnect();
      roomRef.current = null;
    };
  }, [slug, live]);

  useEffect(() => {
    function syncFullscreen() {
      setFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => document.removeEventListener("fullscreenchange", syncFullscreen);
  }, []);

  async function toggleFullscreen() {
    const frame = frameRef.current;
    if (!frame) {
      return;
    }
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      await frame.requestFullscreen();
    } catch {
      setError("Helskärm kunde inte startas.");
    }
  }

  if (!live) {
    return (
      <div className="flex aspect-video items-center justify-center bg-[#050914] text-[var(--muted)]">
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
