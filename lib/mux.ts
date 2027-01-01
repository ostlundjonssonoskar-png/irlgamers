const MUX_API_BASE = "https://api.mux.com";
const LIVE_CHECK_TTL_MS = 5000;
const LIVE_CHECK_TIMEOUT_MS = 2500;

export const MUX_RTMPS_URL = "rtmps://global-live.mux.com:443/app";
export const MUX_SRT_URL = "srt://global-live.mux.com:6001";

const liveCache = new Map<string, { value: boolean; expiresAt: number }>();
const liveInflight = new Map<string, Promise<boolean>>();

export type MuxLiveStream = {
  id: string;
  streamKey: string;
  srtPassphrase: string | null;
  playbackId: string;
  status: string;
};

type MuxPlaybackId = {
  id?: string;
  policy?: string;
};

type MuxLiveStreamPayload = {
  id?: string;
  stream_key?: string;
  srt_passphrase?: string;
  status?: string;
  playback_ids?: MuxPlaybackId[];
};

function muxTokenId(): string | null {
  return process.env.MUX_TOKEN_ID?.trim() || null;
}

function muxTokenSecret(): string | null {
  return process.env.MUX_TOKEN_SECRET?.trim() || null;
}

export function muxApiConfigured(): boolean {
  return Boolean(muxTokenId() && muxTokenSecret());
}

export function isMuxPlaybackId(value: string): boolean {
  return /^[A-Za-z0-9]+$/.test(value);
}

export function muxSrtPublishUrl(streamKey: string, passphrase: string): string | null {
  const key = streamKey.trim();
  const secret = passphrase.trim();
  if (!key || !secret) {
    return null;
  }
  const params = new URLSearchParams({ streamid: key, passphrase: secret });
  return `${MUX_SRT_URL}?${params.toString()}`;
}

export function muxPlaybackUrl(playbackId: string): string | null {
  if (!isMuxPlaybackId(playbackId)) {
    return null;
  }
  return `https://stream.mux.com/${playbackId}.m3u8`;
}

export function muxPlayerSrc(
  playbackId: string,
  input?: { title?: string; viewerUserId?: string },
): string | null {
  if (!isMuxPlaybackId(playbackId)) {
    return null;
  }
  const params = new URLSearchParams();
  params.set("autoplay", "1");
  params.set("muted", "1");
  params.set("accent-color", "#2f7bff");
  if (input?.title) {
    params.set("metadata-video-title", input.title.slice(0, 1024));
  }
  if (input?.viewerUserId) {
    params.set("metadata-viewer-user-id", input.viewerUserId.slice(0, 1024));
  }
  params.set("metadata-video-id", playbackId);
  return `https://player.mux.com/${playbackId}?${params.toString()}`;
}

function publicPlaybackId(playbackIds: MuxPlaybackId[] | undefined): string | null {
  const match = playbackIds?.find((item) => item.policy === "public" && item.id);
  return match?.id && isMuxPlaybackId(match.id) ? match.id : null;
}

function readLiveStream(payload: MuxLiveStreamPayload | undefined): MuxLiveStream | null {
  const id = payload?.id?.trim() ?? "";
  const streamKey = payload?.stream_key?.trim() ?? "";
  const playbackId = publicPlaybackId(payload?.playback_ids);
  if (!id || !streamKey || !playbackId) {
    return null;
  }
  return {
    id,
    streamKey,
    srtPassphrase: payload?.srt_passphrase?.trim() || null,
    playbackId,
    status: payload?.status ?? "idle",
  };
}

async function muxRequest(path: string, init?: RequestInit): Promise<MuxLiveStreamPayload> {
  const tokenId = muxTokenId();
  const tokenSecret = muxTokenSecret();
  if (!tokenId || !tokenSecret) {
    throw new Error("Mux är inte konfigurerat.");
  }

  const response = await fetch(`${MUX_API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Basic ${Buffer.from(`${tokenId}:${tokenSecret}`).toString("base64")}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Mux-anropet misslyckades.");
  }

  if (response.status === 204) {
    return {};
  }

  const body = (await response.json().catch(() => null)) as { data?: MuxLiveStreamPayload } | null;
  return body?.data ?? {};
}

export async function createMuxLiveStream(passthrough: string): Promise<MuxLiveStream> {
  const data = await muxRequest("/video/v1/live-streams", {
    method: "POST",
    body: JSON.stringify({
      playback_policies: ["public"],
      new_asset_settings: { playback_policies: ["public"] },
      latency_mode: "low",
      passthrough: passthrough.slice(0, 255),
    }),
  });
  const stream = readLiveStream(data);
  if (!stream) {
    throw new Error("Mux skapade ingen streamingnyckel.");
  }
  return stream;
}

export async function retrieveMuxLiveStream(liveStreamId: string): Promise<MuxLiveStream | null> {
  const data = await muxRequest(`/video/v1/live-streams/${encodeURIComponent(liveStreamId)}`);
  return readLiveStream(data);
}

export async function resetMuxStreamKey(liveStreamId: string): Promise<MuxLiveStream> {
  const data = await muxRequest(
    `/video/v1/live-streams/${encodeURIComponent(liveStreamId)}/reset-stream-key`,
    { method: "POST" },
  );
  const stream = readLiveStream(data);
  if (!stream) {
    throw new Error("Mux kunde inte skapa en ny streamingnyckel.");
  }
  return stream;
}

export async function deleteMuxLiveStream(liveStreamId: string): Promise<void> {
  await muxRequest(`/video/v1/live-streams/${encodeURIComponent(liveStreamId)}`, {
    method: "DELETE",
  });
}

async function probeMuxPlaylist(playbackId: string): Promise<boolean> {
  const url = muxPlaybackUrl(playbackId);
  if (!url) {
    return false;
  }
  try {
    const response = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(LIVE_CHECK_TIMEOUT_MS),
    });
    if (!response.ok) {
      return false;
    }
    const body = await response.text();
    return body.includes("#EXTM3U");
  } catch {
    return false;
  }
}

export async function muxPlaylistIsLive(playbackId: string | null | undefined): Promise<boolean> {
  if (!playbackId || !isMuxPlaybackId(playbackId)) {
    return false;
  }
  const cached = liveCache.get(playbackId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }
  const pending = liveInflight.get(playbackId);
  if (pending) {
    return pending;
  }
  const check = probeMuxPlaylist(playbackId)
    .then((value) => {
      liveCache.set(playbackId, { value, expiresAt: Date.now() + LIVE_CHECK_TTL_MS });
      return value;
    })
    .finally(() => {
      liveInflight.delete(playbackId);
    });
  liveInflight.set(playbackId, check);
  return check;
}
