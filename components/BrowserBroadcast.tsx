"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type BrowserBroadcastProps = {
  whipUrl: string | null;
  streamKey: string;
  slug: string;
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

function preferH264(peer: RTCPeerConnection) {
  const capabilities = RTCRtpSender.getCapabilities?.("video");
  if (!capabilities) {
    return;
  }
  const h264 = capabilities.codecs.filter((codec) => /h264/i.test(codec.mimeType));
  if (h264.length === 0) {
    return;
  }
  const rest = capabilities.codecs.filter((codec) => !/h264/i.test(codec.mimeType));
  for (const transceiver of peer.getTransceivers()) {
    if (transceiver.sender.track?.kind !== "video") {
      continue;
    }
    try {
      transceiver.setCodecPreferences([...h264, ...rest]);
    } catch {
      // Browsers without codec preferences keep their default order.
    }
  }
}

function whipErrorMessage(status: number): string {
  if (status === 401 || status === 403) {
    return "Streamnyckeln godkändes inte. Uppdatera sidan och försök igen.";
  }
  if (status === 404) {
    return "Mediaservern saknar webbsändning. Kontrollera att WebRTC är öppet på stream.irlgamers.se.";
  }
  return "Sändningen kunde inte startas. Kontrollera mediaservern.";
}

export function BrowserBroadcast({ whipUrl }: BrowserBroadcastProps) {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [mics, setMics] = useState<MediaDeviceInfo[]>([]);
  const [cameraId, setCameraId] = useState("");
  const [micId, setMicId] = useState("");
  const [muted, setMuted] = useState(false);
  const [live, setLive] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      peerRef.current?.close();
    };
  }, []);

  function stopTracks() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }

  async function refreshDevices() {
    const devices = await navigator.mediaDevices.enumerateDevices();
    setCameras(devices.filter((device) => device.kind === "videoinput"));
    setMics(devices.filter((device) => device.kind === "audioinput"));
  }

  async function startPreview() {
    setError("");
    stopTracks();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: cameraId ? { deviceId: { exact: cameraId } } : true,
        audio: micId ? { deviceId: { exact: micId } } : true,
      });
      streamRef.current = stream;
      stream.getAudioTracks().forEach((track) => {
        track.enabled = !muted;
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      await refreshDevices();
    } catch (previewError) {
      setError(mediaErrorMessage(previewError));
    }
  }

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    streamRef.current?.getAudioTracks().forEach((track) => {
      track.enabled = !next;
    });
  }

  async function goLive() {
    if (!whipUrl) {
      setError("Mediaservern är inte konfigurerad.");
      return;
    }
    setError("");
    if (!streamRef.current) {
      await startPreview();
    }
    const stream = streamRef.current;
    if (!stream) {
      setError("Kunde inte starta kamera eller mikrofon.");
      return;
    }

    const peer = new RTCPeerConnection();
    peerRef.current = peer;
    stream.getTracks().forEach((track) => peer.addTrack(track, stream));
    preferH264(peer);

    try {
      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);

      const response = await fetch(whipUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/sdp",
        },
        body: offer.sdp ?? "",
      });
      if (!response.ok) {
        setError(whipErrorMessage(response.status));
        peer.close();
        peerRef.current = null;
        return;
      }
      const answer = await response.text();
      await peer.setRemoteDescription({ type: "answer", sdp: answer });
      setLive(true);
      router.refresh();
    } catch {
      setError("Mediaservern kunde inte nås. Kontrollera nätverket och försök igen.");
      peer.close();
      peerRef.current = null;
    }
  }

  function stopLive() {
    peerRef.current?.close();
    peerRef.current = null;
    setLive(false);
    router.refresh();
  }

  return (
    <section className="panel p-5">
      <h2 className="display text-3xl text-[var(--paper)]">Sänd direkt från webbläsaren</h2>
      <p className="mt-2 text-sm text-[var(--muted)]">
        Använd kamera och mikrofon på telefon eller dator. Ingen OBS behövs.
      </p>
      <video ref={videoRef} className="mt-4 aspect-video w-full bg-black" muted playsInline autoPlay />
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-sm text-[var(--soft)]">
          Kamera
          <select
            className="field mt-1"
            value={cameraId}
            onChange={(event) => setCameraId(event.target.value)}
          >
            <option value="">Standardkamera</option>
            {cameras.map((device) => (
              <option key={device.deviceId} value={device.deviceId}>
                {device.label || "Kamera"}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm text-[var(--soft)]">
          Mikrofon
          <select
            className="field mt-1"
            value={micId}
            onChange={(event) => setMicId(event.target.value)}
          >
            <option value="">Standardmikrofon</option>
            {mics.map((device) => (
              <option key={device.deviceId} value={device.deviceId}>
                {device.label || "Mikrofon"}
              </option>
            ))}
          </select>
        </label>
      </div>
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
