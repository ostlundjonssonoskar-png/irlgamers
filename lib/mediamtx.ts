import { mediaMtxApiUrl } from "@/lib/live-config";

export type LivePath = {
  name: string;
  ready: boolean;
  readers: number;
};

type PathListResponse = {
  items?: Array<{
    name?: string;
    ready?: boolean;
    readers?: unknown[];
  }>;
};

function apiHeaders(): HeadersInit {
  const secret = process.env.MEDIAMTX_API_SECRET;
  return secret ? { Authorization: `Bearer ${secret}` } : {};
}

export async function listLivePaths(): Promise<LivePath[]> {
  const base = mediaMtxApiUrl();
  if (!base) {
    return [];
  }

  try {
    const response = await fetch(`${base}/v3/paths/list`, {
      headers: apiHeaders(),
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) {
      return [];
    }
    const data = (await response.json()) as PathListResponse;
    return (data.items ?? [])
      .filter((item) => item.name && item.ready)
      .map((item) => ({
        name: String(item.name),
        ready: true,
        readers: Array.isArray(item.readers) ? item.readers.length : 0,
      }));
  } catch {
    return [];
  }
}

export async function getLivePath(slug: string): Promise<LivePath | null> {
  const paths = await listLivePaths();
  return paths.find((path) => path.name === slug) ?? null;
}

async function kickListed(
  listUrl: string,
  kickUrl: (id: string) => string,
  slug: string,
): Promise<void> {
  const base = mediaMtxApiUrl();
  if (!base) {
    return;
  }
  const response = await fetch(`${base}${listUrl}`, {
    headers: apiHeaders(),
    cache: "no-store",
  });
  if (!response.ok) {
    return;
  }
  const data = (await response.json()) as {
    items?: Array<{ id?: string; path?: string }>;
  };
  for (const item of data.items ?? []) {
    if (item.id && item.path === slug) {
      await fetch(`${base}${kickUrl(item.id)}`, {
        method: "POST",
        headers: apiHeaders(),
      });
    }
  }
}

export async function stopLivePath(slug: string): Promise<void> {
  await kickListed("/v3/rtmpconns/list", (id) => `/v3/rtmpconns/kick/${id}`, slug);
  await kickListed(
    "/v3/webrtcsessions/list",
    (id) => `/v3/webrtcsessions/kick/${id}`,
    slug,
  );
}
