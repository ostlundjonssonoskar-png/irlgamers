import { MUX_RTMPS_URL, muxApiConfigured } from "@/lib/mux";
import { DEFAULT_HLS_BASE_URL, DEFAULT_RTMPS_URL, mediaPath } from "@/lib/stream-auth";

function trimUrl(value: string | undefined): string | null {
  const trimmed = value?.trim().replace(/\/$/, "");
  return trimmed || null;
}

export function livePublicUrl(): string | null {
  return trimUrl(process.env.LIVE_PUBLIC_URL) || trimUrl(process.env.HLS_BASE_URL) || DEFAULT_HLS_BASE_URL;
}

export function liveWhipUrl(): string | null {
  return trimUrl(process.env.LIVE_WHIP_URL) || `${livePublicUrl()}/webrtc`;
}

export function liveRtmpUrl(): string | null {
  if (muxApiConfigured()) {
    return MUX_RTMPS_URL;
  }
  const raw = trimUrl(process.env.LIVE_RTMP_URL) || trimUrl(process.env.RTMPS_URL) || DEFAULT_RTMPS_URL;
  if (!raw) {
    return null;
  }
  // RootEncoder and OBS both need the MediaMTX application name in the server URL.
  return raw.endsWith("/live") ? raw : `${raw}/live`;
}

export function rtmpPublishUrl(serverUrl: string, streamKey: string): string {
  return `${serverUrl.replace(/\/$/, "")}/${streamKey.replace(/^\//, "")}`;
}

export function mediaMtxApiUrl(): string | null {
  return trimUrl(process.env.MEDIAMTX_API_URL);
}

export function mediaServerConfigured(): boolean {
  return Boolean(livePublicUrl() && mediaMtxApiUrl());
}

export function hlsPlaybackUrl(ingestId: string): string | null {
  const base = livePublicUrl();
  if (!base || !ingestId) {
    return null;
  }
  return `${base}/${mediaPath(ingestId)}/index.m3u8`;
}

export function whipPublishUrl(ingestId: string, streamKey: string): string | null {
  const base = liveWhipUrl();
  if (!base || !ingestId || !streamKey) {
    return null;
  }
  const token = new URLSearchParams(streamKey.split("?")[1] ?? "").get("token");
  const version = new URLSearchParams(streamKey.split("?")[1] ?? "").get("v");
  const query = new URLSearchParams();
  if (token) {
    query.set("token", token);
  }
  if (version) {
    query.set("v", version);
  }
  const suffix = query.toString();
  return `${base}/${mediaPath(ingestId)}/whip${suffix ? `?${suffix}` : ""}`;
}
