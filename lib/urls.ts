const BLOCKED_HOST_PARTS = [
  "youtube.com",
  "youtu.be",
  "netflix.com",
  "viaplay.",
  "hbomax.com",
  "max.com",
  "disneyplus.com",
  "primevideo.com",
  "tv4play.",
  "svtplay.se",
  "dplay.",
  "discoveryplus.",
  "twitch.tv",
  "vimeo.com",
  "dailymotion.com",
  "tiktok.com",
  "facebook.com",
  "instagram.com",
];

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function parseHttpUrl(value: string): URL | null {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }
    return url;
  } catch {
    return null;
  }
}

export function isBlockedMediaHost(url: URL): boolean {
  const host = url.hostname.toLowerCase();
  return BLOCKED_HOST_PARTS.some(
    (part) => host === part || host.endsWith(`.${part}`) || host.includes(part),
  );
}

export function isHlsUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.pathname.toLowerCase().includes(".m3u8");
  } catch {
    return url.toLowerCase().includes(".m3u8");
  }
}

export function blobUploadsEnabled(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}
