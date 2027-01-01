import { createHmac, timingSafeEqual } from "node:crypto";

const CHANNEL_ID_PATTERN = /^[a-z0-9]{32}$/i;
const STREAM_ID_ALPHABET = "abcdefghijklmnopqrstuvwxyz234567";
const PUBLISH_TOKEN_PATTERN = /^[a-f0-9]{64}$/;

export const DEFAULT_RTMPS_URL = "rtmps://ingest.irlgamers.se:1936/live";
export const DEFAULT_HLS_BASE_URL = "https://stream.irlgamers.se";

export function streamAuthSecret(): string | null {
  const secret = process.env.STREAM_AUTH_SECRET?.trim() || process.env.AUTH_SECRET?.trim() || "";
  return secret.length >= 32 ? secret : null;
}

export function isValidChannelId(value: string): boolean {
  return CHANNEL_ID_PATTERN.test(value);
}

function base32(bytes: Uint8Array): string {
  let value = 0;
  let bits = 0;
  let output = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += STREAM_ID_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += STREAM_ID_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

export function streamIdForUid(uid: string, secret = streamAuthSecret()): string | null {
  if (!secret || !uid.trim()) {
    return null;
  }
  const digest = createHmac("sha256", secret).update(`stream-id:${uid}`).digest();
  return base32(digest.subarray(0, 20));
}

export function createPublishToken(channelId: string, keyVersion: number): string | null {
  const secret = streamAuthSecret();
  if (!secret || !isValidChannelId(channelId) || !Number.isInteger(keyVersion) || keyVersion < 0) {
    return null;
  }
  return createHmac("sha256", secret).update(`${channelId}:${keyVersion}`).digest("hex");
}

export function publishTokenMatches(channelId: string, keyVersion: number, token: string): boolean {
  const expected = createPublishToken(channelId, keyVersion);
  const normalized = token.trim().toLowerCase();
  if (!expected || !PUBLISH_TOKEN_PATTERN.test(normalized)) {
    return false;
  }
  return timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(normalized, "hex"));
}

export type PublishAttempt = {
  channelId: string;
  token: string;
  version: number;
};

function readAttemptVersion(raw: string | null): number {
  if (!raw || !/^\d{1,9}$/.test(raw)) {
    return 0;
  }
  return Number(raw);
}

function decodeAuthValue(value: string): string {
  if (!/%[0-9a-f]{2}/i.test(value)) {
    return value;
  }
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function splitPathAndQuery(rawPath: string): { path: string; query: string } {
  const decoded = decodeAuthValue(rawPath).replace(/^\/+/, "").replace(/\/+$/, "");
  const embedded = decoded.indexOf("?");
  if (embedded === -1) {
    return { path: decoded, query: "" };
  }
  return {
    path: decoded.slice(0, embedded).replace(/\/+$/, ""),
    query: decoded.slice(embedded + 1),
  };
}

export function readPublishAttempt(payload: {
  action?: string;
  path?: string;
  query?: string;
  token?: string;
  password?: string;
}): PublishAttempt | null {
  if (payload.action !== "publish") {
    return null;
  }

  const split = splitPathAndQuery(payload.path ?? "");
  const query = new URLSearchParams(decodeAuthValue(payload.query ?? "").replace(/^\?/, ""));
  const embedded = new URLSearchParams(split.query);
  const path = split.path;
  const token =
    payload.token || query.get("token") || embedded.get("token") || payload.password || "";
  const version = readAttemptVersion(query.get("v") ?? embedded.get("v"));

  const match = /^live\/([a-z0-9]{32})$/i.exec(path);
  const channelId = match?.[1]?.toLowerCase() ?? "";
  if (!isValidChannelId(channelId)) {
    return null;
  }
  return { channelId, token: token.trim().toLowerCase(), version };
}

export function obsStreamKey(channelId: string, version: number): string | null {
  const token = createPublishToken(channelId, version);
  if (!token) {
    return null;
  }
  return version > 0 ? `${channelId}?token=${token}&v=${version}` : `${channelId}?token=${token}`;
}

export function mediaPath(channelId: string): string {
  return `live/${channelId}`;
}
