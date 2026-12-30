"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Room, Track } from "livekit-client";

type BrowserBroadcastProps = {
  slug: string;
};

type TokenResponse = {
  url?: string;
  token?: string;
  error?: string;
};

function mediaErrorMessage(error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return "Kamera eller mikrofon nekades. Tillåt åtkomst i webbläsaren och försök igen.";
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return "Ingen kamera eller mikrofon hittades.";
  }
  if (name === "NotReadableError") {
    return "Kameran eller mikrofonen används redan av ett annat program.";
  }
  return "Kunde inte starta kamera eller mikrofon.";
}

function connectErrorMessage(error: unknown, fallback?: string): string {
  if (fallback) {
    return fallback;
  }
  const text = error instanceof Error ? error.message.toLowerCase() : "";
  if (text.includes("quota") || text.includes("limit") || text.includes("429")) {
    return "LiveKit-kvoten är slut. Försök igen senare.";
  }
  return "Mediaservern kunde inte nås.";
}

export function BrowserBroadcast({ slug }: BrowserBroadcastProps) {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const roomRef = useRef<Room | null>(null);
  const [muted, setMuted] = useState(false);
  const [live, setLive] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      void roomRef.current?.disconnect();
      roomRef.current = null;
    };
  }, []);

  async function startPreview() {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720, frameRate: 24 },
        audio: true,
      });
      stream.getAudioTracks().forEach((track) => {
        track.enabled = !muted;
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      stream.getTracks().forEach((track) => track.stop());
    } catch (previewError) {
      setError(mediaErrorMessage(previewError));
    }
  }

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    const publication = roomRef.current?.localParticipant.getTrackPublication(Track.Source.Microphone);
    if (next) {
      void publication?.mute();
    } else {
      void publication?.unmute();
    }
  }

  async function goLive() {
    setError("");
    const room = new Room({
      adaptiveStream: true,
      dynacast: true,
      videoCaptureDefaults: { resolution: { width: 1280, height: 720, frameRate: 24 } },
      publishDefaults: {
        videoEncoding: { maxBitrate: 1_200_000, maxFramerate: 24 },
        audioPreset: { maxBitrate: 64_000 },
      },
    });
    roomRef.current = room;
    try {
      const response = await fetch("/api/livekit/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, role: "publish" }),
      });
      const data = (await response.json().catch(() => null)) as TokenResponse | null;
      if (!response.ok || !data?.url || !data.token) {
        setError(connectErrorMessage(null, data?.error ?? "Sändningen kunde inte startas."));
        return;
      }
      await room.connect(data.url, data.token);
      await room.localParticipant.setCameraEnabled(true);
      await room.localParticipant.setMicrophoneEnabled(!muted);
      const camera = room.localParticipant.getTrackPublication(Track.Source.Camera)?.track;
      if (camera && videoRef.current) {
        camera.attach(videoRef.current);
      }
      setLive(true);
      router.refresh();
    } catch (connectError) {
      setError(
        connectError instanceof DOMException
          ? mediaErrorMessage(connectError)
          : connectErrorMessage(connectError),
      );
      await room.disconnect();
      roomRef.current = null;
    }
  }

  function stopLive() {
    void roomRef.current?.disconnect();
    roomRef.current = null;
    setLive(false);
    router.refresh();
  }

  return (
    <section className="panel p-5">
      <h2 className="display text-3xl text-[var(--paper)]">Sänd direkt från webbläsaren</h2>
      <p className="mt-2 text-sm text-[var(--muted)]">
        Använd kamera och mikrofon på telefon eller dator. Bilden skickas i 720p med måttlig bithastighet.
      </p>
      <video ref={videoRef} className="mt-4 aspect-video w-full bg-black" muted playsInline autoPlay />
      {error ? <p className="mt-3 text-sm text-red-300">{error}</p> : null}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="btn-secondary min-h-11 px-4" onClick={() => void startPreview()}>
          Starta förhandsvisning
        </button>
        <button type="button" className="btn-secondary min-h-11 px-4" onClick={toggleMute}>
          {muted ? "Slå på mikrofon" : "Stäng av mikrofon"}
        </button>
        {live ? (
          <button type="button" className="btn-primary min-h-11 px-4" onClick={stopLive}>
            Avsluta sändning
          </button>
        ) : (
          <button type="button" className="btn-primary min-h-11 px-4" onClick={() => void goLive()}>
            Gå live
          </button>
        )}
      </div>
    </section>
  );
}
