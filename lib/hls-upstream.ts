import { livePublicUrl } from "@/lib/live-config";

const PATH_PATTERN = /^live\/[a-z0-9]{32}\/[A-Za-z0-9._-]+$/;

export function isPlaybackPath(path: string): boolean {
  return PATH_PATTERN.test(path);
}

export async function fetchMediaHls(path: string): Promise<Response | null> {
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
      signal: AbortSignal.timeout(8000),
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

export async function hlsPlaylistIsLive(ingestId: string): Promise<boolean> {
  try {
    const response = await fetchMediaHls(`live/${ingestId}/index.m3u8`);
    if (!response?.ok) {
      return false;
    }
    const body = await response.text();
    return body.includes("#EXTM3U");
  } catch {
    return false;
  }
}

export function rewritePlaylist(playlist: string): string {
  return playlist;
}
