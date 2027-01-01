import { after } from "next/server";
import { livePublicUrl } from "@/lib/live-config";

const PATH_PATTERN = /^live\/[a-z0-9]{32}\/[A-Za-z0-9._-]+$/;

export function isPlaybackPath(path: string): boolean {
  return PATH_PATTERN.test(path);
}

const LIVE_CHECK_TTL_MS = 5000;
const LIVE_CHECK_TIMEOUT_MS = 2000;
const liveCache = new Map<string, { value: boolean; expiresAt: number }>();
const liveInflight = new Map<string, Promise<boolean>>();

export async function fetchMediaHls(
  path: string,
  timeoutMs = 8000,
): Promise<Response | null> {
  const base = livePublicUrl();
  if (!base || !isPlaybackPath(path)) {
    return null;
  }

  let cookie = "";
  let current = `${base}/${path}`;

  for (let hop = 0; hop < 4; hop += 1) {
    const response = await fetch(current, {
      headers: cookie ? { cookie } : undefined,
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    const setCookie = response.headers.get("set-cookie");
    if (setCookie) {
      cookie = setCookie.split(";")[0] ?? cookie;
    }
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) {
        return response;
      }
      current = new URL(location, current).toString();
      continue;
    }
    return response;
  }

  return null;
}

async function probePlaylistIsLive(ingestId: string): Promise<boolean> {
  try {
    const response = await fetchMediaHls(
      `live/${ingestId}/index.m3u8`,
      LIVE_CHECK_TIMEOUT_MS,
    );
    if (!response?.ok) {
      return false;
    }
    const body = await response.text();
    return body.includes("#EXTM3U");
  } catch {
    return false;
  }
}

function refreshPlaylistIsLive(ingestId: string): Promise<boolean> {
  const pending = liveInflight.get(ingestId);
  if (pending) {
    return pending;
  }

  const probe = probePlaylistIsLive(ingestId)
    .then((value) => {
      liveCache.set(ingestId, {
        value,
        expiresAt: Date.now() + LIVE_CHECK_TTL_MS,
      });
      return value;
    })
    .finally(() => {
      liveInflight.delete(ingestId);
    });
  liveInflight.set(ingestId, probe);
  return probe;
}

function refreshPlaylistIsLiveLater(ingestId: string): void {
  const refresh = () => {
    void refreshPlaylistIsLive(ingestId);
  };
  try {
    after(refresh);
  } catch {
    refresh();
  }
}

export async function hlsPlaylistIsLive(ingestId: string): Promise<boolean> {
  const cached = liveCache.get(ingestId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }
  if (cached) {
    refreshPlaylistIsLiveLater(ingestId);
    return cached.value;
  }

  return refreshPlaylistIsLive(ingestId);
}

