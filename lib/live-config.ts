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
  return trimUrl(process.env.LIVE_RTMP_URL) || trimUrl(process.env.RTMPS_URL) || DEFAULT_RTMPS_URL;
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
  return `/api/playback/${mediaPath(ingestId)}/index.m3u8`;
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
