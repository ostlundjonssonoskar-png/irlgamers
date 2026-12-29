export function livePublicUrl(): string | null {
  const value = process.env.LIVE_PUBLIC_URL?.replace(/\/$/, "");
  return value || null;
}

export function liveWhipUrl(): string | null {
  const value = process.env.LIVE_WHIP_URL?.replace(/\/$/, "");
  return value || livePublicUrl();
}

export function liveRtmpUrl(): string | null {
  const value = process.env.LIVE_RTMP_URL?.replace(/\/$/, "");
  return value || null;
}

export function mediaMtxApiUrl(): string | null {
  const value = process.env.MEDIAMTX_API_URL?.replace(/\/$/, "");
  return value || null;
}

export function mediaServerConfigured(): boolean {
  return Boolean(livePublicUrl() && mediaMtxApiUrl());
}

export function hlsPlaybackUrl(slug: string): string | null {
  const base = livePublicUrl();
  if (!base) {
    return null;
  }
  return `${base}/${encodeURIComponent(slug)}/index.m3u8`;
}

export function whipPublishUrl(slug: string): string | null {
  const base = liveWhipUrl();
  if (!base) {
    return null;
  }
  return `${base}/${encodeURIComponent(slug)}/whip`;
}
