"use client";

import { useEffect, useRef, useState } from "react";

type BrowserBroadcastProps = {
  whipUrl: string | null;
  streamKey: string;
  slug: string;
};

export function BrowserBroadcast({ whipUrl, streamKey, slug }: BrowserBroadcastProps) {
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
    const offer = await peer.createOffer();
    await peer.setLocalDescription(offer);

    const response = await fetch(whipUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/sdp",
        Authorization: `Basic ${btoa(`${slug}:${streamKey}`)}`,
      },
      body: offer.sdp ?? "",
    });
    if (!response.ok) {
      setError("Sändningen kunde inte startas. Kontrollera mediaservern.");
      peer.close();
      return;
    }
    const answer = await response.text();
    await peer.setRemoteDescription({ type: "answer", sdp: answer });
    setLive(true);
  }

  function stopLive() {
    peerRef.current?.close();
    peerRef.current = null;
    setLive(false);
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
