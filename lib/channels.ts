import { randomBytes } from "crypto";
import { cache } from "react";
import { query } from "@/lib/db";
import { hlsPlaylistIsLive } from "@/lib/hls-upstream";
import { readLiveRooms } from "@/lib/livekit";
import {
  createMuxLiveStream,
  deleteMuxLiveStream,
  muxApiConfigured,
  muxPlaylistIsLive,
  muxSrtPublishUrl,
  resetMuxStreamKey,
  retrieveMuxLiveStream,
} from "@/lib/mux";
import { obsStreamKey, streamIdForUid } from "@/lib/stream-auth";
import { fallbackUsername, isValidUsername, normalizeUsername } from "@/lib/usernames";

export type LiveCategory = {
  id: string;
  slug: string;
  name: string;
  coverUrl: string | null;
};

export type LiveChannel = {
  id: string;
  userId: string;
  slug: string;
  displayName: string;
  title: string;
  categoryId: string | null;
  categoryName: string | null;
  categorySlug: string | null;
  banned: boolean;
  ingestId: string;
  keyVersion: number;
  streamKey?: string;
  srtPassphrase?: string;
  srtUrl?: string;
  muxPlaybackId: string | null;
  muxLive: boolean;
  live: boolean;
  viewers: number;
  avatarUrl: string | null;
  bannerUrl: string | null;
  about: string;
};

type ChannelRow = {
  id: string;
  user_id: string;
  slug: string;
  display_name: string;
  title: string;
  category_id: string | null;
  category_name: string | null;
  category_slug: string | null;
  banned: boolean;
  stream_key: string;
  ingest_id: string | null;
  key_version: number;
  mux_live_stream_id: string | null;
  mux_playback_id: string | null;
  avatar_url: string | null;
  banner_url: string | null;
  about: string;
};

const CHANNEL_SELECT = `
  c.id::text, c.user_id::text, c.slug, c.display_name, c.title,
  c.category_id::text, cat.name AS category_name, cat.slug AS category_slug,
  c.banned, c.stream_key, c.ingest_id, c.key_version,
  c.mux_live_stream_id, c.mux_playback_id,
  c.avatar_url, c.banner_url, c.about
`;

function mapChannel(row: ChannelRow, live = false, viewers = 0, muxLive = false): LiveChannel {
  return {
    id: row.id,
    userId: row.user_id,
    slug: row.slug,
    displayName: row.display_name,
    title: row.title,
    categoryId: row.category_id,
    categoryName: row.category_name,
    categorySlug: row.category_slug,
    banned: row.banned,
    ingestId: row.ingest_id ?? "",
    keyVersion: row.key_version ?? 0,
    muxPlaybackId: row.mux_playback_id,
    muxLive,
    live,
    viewers,
    avatarUrl: row.avatar_url,
    bannerUrl: row.banner_url,
    about: row.about ?? "",
  };
}

async function withMuxPlaybackId(row: ChannelRow): Promise<ChannelRow> {
  if (!muxApiConfigured() || row.mux_playback_id) {
    return row;
  }
  try {
    const mux = await ensureMuxLiveStream(row.user_id);
    return mux ? { ...row, mux_playback_id: mux.playbackId } : row;
  } catch {
    return row;
  }
}

async function channelLiveState(
  row: ChannelRow,
  livekitLive: boolean,
): Promise<{ live: boolean; muxLive: boolean }> {
  if (row.banned) {
    return { live: false, muxLive: false };
  }
  const muxLive = await muxPlaylistIsLive(row.mux_playback_id);
  if (livekitLive || muxLive) {
    return { live: true, muxLive };
  }
  return { live: await rtmpIsLive(row.ingest_id), muxLive: false };
}

async function saveMuxLiveStream(
  userId: string,
  stream: { id: string; playbackId: string; streamKey: string; srtPassphrase: string | null },
): Promise<boolean> {
  const result = await query(
    `UPDATE live_channels
     SET mux_live_stream_id = $2,
         mux_playback_id = $3,
         mux_stream_key = $4,
         mux_srt_passphrase = $5,
         updated_at = now()
     WHERE user_id = $1 AND mux_live_stream_id IS NULL`,
    [userId, stream.id, stream.playbackId, stream.streamKey, stream.srtPassphrase],
  );
  return (result.rowCount ?? 0) > 0;
}

async function readMuxCredentials(userId: string): Promise<{
  liveStreamId: string | null;
  playbackId: string | null;
  streamKey: string | null;
  srtPassphrase: string | null;
} | null> {
  const result = await query<{
    mux_live_stream_id: string | null;
    mux_playback_id: string | null;
    mux_stream_key: string | null;
    mux_srt_passphrase: string | null;
  }>(
    `SELECT mux_live_stream_id, mux_playback_id, mux_stream_key, mux_srt_passphrase
     FROM live_channels
     WHERE user_id = $1`,
    [userId],
  );
  const row = result.rows[0];
  if (!row) {
    return null;
  }
  return {
    liveStreamId: row.mux_live_stream_id,
    playbackId: row.mux_playback_id,
    streamKey: row.mux_stream_key,
    srtPassphrase: row.mux_srt_passphrase,
  };
}

async function saveRetrievedMuxStream(
  userId: string,
  stream: { playbackId: string; streamKey: string; srtPassphrase: string | null },
): Promise<void> {
  await query(
    `UPDATE live_channels
     SET mux_playback_id = $2,
         mux_stream_key = $3,
         mux_srt_passphrase = $4,
         updated_at = now()
     WHERE user_id = $1`,
    [userId, stream.playbackId, stream.streamKey, stream.srtPassphrase],
  );
}

export async function ensureMuxLiveStream(userId: string): Promise<{
  playbackId: string;
  streamKey: string;
  srtPassphrase: string | null;
} | null> {
  if (!muxApiConfigured()) {
    return null;
  }

  const existing = await readMuxCredentials(userId);
  if (!existing) {
    return null;
  }
  if (existing.playbackId && existing.streamKey && existing.srtPassphrase) {
    return {
      playbackId: existing.playbackId,
      streamKey: existing.streamKey,
      srtPassphrase: existing.srtPassphrase,
    };
  }
  if (existing.liveStreamId) {
    const retrieved = await retrieveMuxLiveStream(existing.liveStreamId);
    if (!retrieved) {
      return null;
    }
    await saveRetrievedMuxStream(userId, retrieved);
    return {
      playbackId: retrieved.playbackId,
      streamKey: retrieved.streamKey,
      srtPassphrase: retrieved.srtPassphrase,
    };
  }

  const created = await createMuxLiveStream(userId);
  const ready = created.srtPassphrase
    ? created
    : ((await retrieveMuxLiveStream(created.id)) ?? created);
  const saved = await saveMuxLiveStream(userId, ready);
  if (saved) {
    return {
      playbackId: ready.playbackId,
      streamKey: ready.streamKey,
      srtPassphrase: ready.srtPassphrase,
    };
  }

  await deleteMuxLiveStream(created.id).catch(() => undefined);
  const raced = await readMuxCredentials(userId);
  if (raced?.playbackId && raced.streamKey) {
    return {
      playbackId: raced.playbackId,
      streamKey: raced.streamKey,
      srtPassphrase: raced.srtPassphrase,
    };
  }
  return null;
}

async function ensureIngestId(row: ChannelRow): Promise<ChannelRow> {
  if (row.ingest_id) {
    return row;
  }
  const ingestId = streamIdForUid(row.user_id);
  if (!ingestId) {
    return row;
  }
  await query(
    "UPDATE live_channels SET ingest_id = $2 WHERE id = $1 AND ingest_id IS NULL",
    [row.id, ingestId],
  );
  return { ...row, ingest_id: ingestId };
}

export function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/å/g, "a")
    .replace(/ä/g, "a")
    .replace(/ö/g, "o")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
}

export function newStreamKey(): string {
  return randomBytes(18).toString("hex");
}

export const listCategories = cache(async (): Promise<LiveCategory[]> => {
  const result = await query<{ id: string; slug: string; name: string; cover_url: string | null }>(
    "SELECT id::text, slug, name, cover_url FROM live_categories ORDER BY sort_order, name",
  );
  return result.rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    coverUrl: row.cover_url,
  }));
});

export async function getCategoryBySlug(slug: string): Promise<LiveCategory | null> {
  const result = await query<{ id: string; slug: string; name: string; cover_url: string | null }>(
    "SELECT id::text, slug, name, cover_url FROM live_categories WHERE slug = $1",
    [slug],
  );
  const row = result.rows[0];
  return row
    ? { id: row.id, slug: row.slug, name: row.name, coverUrl: row.cover_url }
    : null;
}

async function rtmpIsLive(ingestId: string | null | undefined): Promise<boolean> {
  return ingestId ? hlsPlaylistIsLive(ingestId) : false;
}

async function withLiveState(rows: ChannelRow[]): Promise<LiveChannel[]> {
  const ready = await Promise.all(
    rows.filter((row) => !row.banned).map(async (row) => withMuxPlaybackId(await ensureIngestId(row))),
  );
  const liveMap = await readLiveRooms(ready.map((row) => row.slug));
  return Promise.all(
    ready.map(async (row) => {
      const live = liveMap.get(row.slug);
      const state = await channelLiveState(row, Boolean(live?.live));
      return mapChannel(row, state.live, live?.viewers ?? 0, state.muxLive);
    }),
  );
}

export const listLiveChannels = cache(async (): Promise<LiveChannel[]> => {
  const result = await query<ChannelRow>(
    `SELECT ${CHANNEL_SELECT}
     FROM live_channels c
     LEFT JOIN live_categories cat ON cat.id = c.category_id
     WHERE c.banned = FALSE
     ORDER BY c.display_name`,
  );
  const channels = await withLiveState(result.rows);
  return channels.filter((channel) => channel.live);
});

export async function searchChannels(q: string): Promise<LiveChannel[]> {
  const result = await query<ChannelRow>(
    `SELECT ${CHANNEL_SELECT}
     FROM live_channels c
     LEFT JOIN live_categories cat ON cat.id = c.category_id
     WHERE c.banned = FALSE
       AND (c.display_name ILIKE $1 OR c.title ILIKE $1 OR c.slug ILIKE $1)
     ORDER BY c.display_name
     LIMIT 40`,
    [`%${q}%`],
  );
  return withLiveState(result.rows);
}

export async function listChannelsByCategory(categoryId: string): Promise<LiveChannel[]> {
  const result = await query<ChannelRow>(
    `SELECT ${CHANNEL_SELECT}
     FROM live_channels c
     LEFT JOIN live_categories cat ON cat.id = c.category_id
     WHERE c.banned = FALSE AND c.category_id = $1
     ORDER BY c.display_name`,
    [categoryId],
  );
  const channels = await withLiveState(result.rows);
  return channels.sort((a, b) => Number(b.live) - Number(a.live));
}

export async function getChannelRecordBySlug(slug: string): Promise<LiveChannel | null> {
  const result = await query<ChannelRow>(
    `SELECT ${CHANNEL_SELECT}
     FROM live_channels c
     LEFT JOIN live_categories cat ON cat.id = c.category_id
     WHERE c.slug = $1`,
    [slug],
  );
  const row = result.rows[0];
  return row ? mapChannel(await withMuxPlaybackId(await ensureIngestId(row))) : null;
}

export async function getChannelByIngestId(
  ingestId: string,
): Promise<(LiveChannel & { keyVersion: number }) | null> {
  const result = await query<ChannelRow>(
    `SELECT ${CHANNEL_SELECT}
     FROM live_channels c
     LEFT JOIN live_categories cat ON cat.id = c.category_id
     WHERE c.ingest_id = $1`,
    [ingestId],
  );
  const row = result.rows[0];
  return row ? mapChannel(row) : null;
}

export async function getChannelBySlug(slug: string): Promise<LiveChannel | null> {
  const channel = await getChannelRecordBySlug(slug);
  if (!channel) {
    return null;
  }
  const live = (await readLiveRooms([channel.slug])).get(channel.slug);
  const livekitLive = Boolean(live?.live) && !channel.banned;
  const muxLive = livekitLive ? false : await muxPlaylistIsLive(channel.muxPlaybackId);
  const hlsLive = livekitLive || muxLive ? false : await rtmpIsLive(channel.ingestId);
  return {
    ...channel,
    muxLive,
    live: (livekitLive || muxLive || hlsLive) && !channel.banned,
    viewers: live?.viewers ?? 0,
  };
}

export async function getChannelByUserId(userId: string): Promise<LiveChannel | null> {
  const result = await query<ChannelRow>(
    `SELECT ${CHANNEL_SELECT}
     FROM live_channels c
     LEFT JOIN live_categories cat ON cat.id = c.category_id
     WHERE c.user_id = $1`,
    [userId],
  );
  const raw = result.rows[0];
  if (!raw) {
    return null;
  }
  const row = await ensureIngestId(raw);
  const live = (await readLiveRooms([row.slug])).get(row.slug);
  let streamKey = row.ingest_id ? obsStreamKey(row.ingest_id, row.key_version) : null;
  let muxPlaybackId = row.mux_playback_id;
  let srtPassphrase: string | undefined;
  let srtUrl: string | undefined;
  if (muxApiConfigured()) {
    try {
      const mux = await ensureMuxLiveStream(row.user_id);
      if (mux) {
        streamKey = mux.streamKey;
        muxPlaybackId = mux.playbackId;
        srtPassphrase = mux.srtPassphrase ?? undefined;
        srtUrl = mux.srtPassphrase
          ? (muxSrtPublishUrl(mux.streamKey, mux.srtPassphrase) ?? undefined)
          : undefined;
      } else {
        streamKey = null;
      }
    } catch {
      streamKey = null;
    }
  }
  const state = await channelLiveState(
    { ...row, mux_playback_id: muxPlaybackId },
    Boolean(live?.live),
  );
  return {
    ...mapChannel(row, state.live, live?.viewers ?? 0, state.muxLive),
    muxPlaybackId,
    streamKey: streamKey ?? undefined,
    srtPassphrase,
    srtUrl,
  };
}

export async function getChannelByStream(
  slug: string,
  streamKey: string,
): Promise<ChannelRow | null> {
  const result = await query<ChannelRow>(
    `SELECT ${CHANNEL_SELECT}
     FROM live_channels c
     LEFT JOIN live_categories cat ON cat.id = c.category_id
     WHERE c.slug = $1 AND c.stream_key = $2`,
    [slug, streamKey],
  );
  return result.rows[0] ?? null;
}

export async function usernameTaken(username: string, exceptUserId?: string): Promise<boolean> {
  const result = await query<{ id: string }>(
    `SELECT id::text FROM users WHERE username = $1 AND ($2::text IS NULL OR id::text <> $2)
     UNION
     SELECT user_id::text FROM live_channels WHERE slug = $1 AND ($2::text IS NULL OR user_id::text <> $2)
     LIMIT 1`,
    [username, exceptUserId ?? null],
  );
  return result.rows.length > 0;
}

export async function ensureChannelForUser(
  userId: string,
  preferredUsername?: string,
): Promise<LiveChannel> {
  const existing = await getChannelByUserId(userId);
  if (existing) {
    await query(
      "UPDATE users SET username = $2 WHERE id = $1 AND (username IS NULL OR username = '')",
      [userId, existing.slug],
    );
    return existing;
  }

  let username = normalizeUsername(preferredUsername ?? "");
  if (!isValidUsername(username) || (await usernameTaken(username, userId))) {
    username = fallbackUsername(userId);
    let suffix = 0;
    while (await usernameTaken(username, userId)) {
      suffix += 1;
      username = `${fallbackUsername(userId)}${suffix}`;
    }
  }

  await query("UPDATE users SET username = $2 WHERE id = $1", [userId, username]);
  return createChannel({ userId, displayName: username, slug: username });
}

export async function createChannel(input: {
  userId: string;
  displayName: string;
  slug: string;
}): Promise<LiveChannel> {
  const result = await query<ChannelRow>(
    `INSERT INTO live_channels (user_id, slug, display_name, stream_key)
     VALUES ($1, $2, $3, $4)
     RETURNING id::text, user_id::text, slug, display_name, title, category_id::text,
               NULL AS category_name, NULL AS category_slug, banned, stream_key,
               ingest_id, key_version, NULL AS mux_live_stream_id, NULL AS mux_playback_id,
               NULL AS avatar_url, NULL AS banner_url, '' AS about`,
    [input.userId, input.slug, input.displayName, newStreamKey()],
  );
  const ingestId = streamIdForUid(input.userId);
  if (ingestId) {
    await query("UPDATE live_channels SET ingest_id = $2 WHERE user_id = $1", [input.userId, ingestId]);
  }
  const row = { ...result.rows[0], ingest_id: ingestId };
  const streamKey = ingestId ? obsStreamKey(ingestId, row.key_version ?? 0) : null;
  return { ...mapChannel(row), streamKey: streamKey ?? undefined };
}

export async function updateChannel(
  userId: string,
  input: {
    title: string;
    categoryId: string | null;
    displayName: string;
    about?: string;
    avatarUrl?: string | null;
    bannerUrl?: string | null;
  },
): Promise<void> {
  await query(
    `UPDATE live_channels
     SET title = $2,
         category_id = $3,
         display_name = $4,
         about = COALESCE($5, about),
         avatar_url = CASE WHEN $6::boolean THEN $7 ELSE avatar_url END,
         banner_url = CASE WHEN $8::boolean THEN $9 ELSE banner_url END,
         updated_at = now()
     WHERE user_id = $1`,
    [
      userId,
      input.title,
      input.categoryId,
      input.displayName,
      input.about ?? null,
      input.avatarUrl !== undefined,
      input.avatarUrl ?? null,
      input.bannerUrl !== undefined,
      input.bannerUrl ?? null,
    ],
  );
}

export async function publicNameForUser(userId: string): Promise<string> {
  const result = await query<{ name: string | null }>(
    `SELECT COALESCE(c.display_name, u.username) AS name
     FROM users u
     LEFT JOIN live_channels c ON c.user_id = u.id
     WHERE u.id = $1`,
    [userId],
  );
  return result.rows[0]?.name || "Tittare";
}

export async function rotateStreamKey(userId: string): Promise<string> {
  if (muxApiConfigured()) {
    const mux = await ensureMuxLiveStream(userId);
    const credentials = await readMuxCredentials(userId);
    if (!mux || !credentials?.liveStreamId) {
      throw new Error("Streamingnyckeln kunde inte bytas.");
    }
    const reset = await resetMuxStreamKey(credentials.liveStreamId);
    const refreshed = reset.srtPassphrase
      ? reset
      : ((await retrieveMuxLiveStream(credentials.liveStreamId)) ?? reset);
    await saveRetrievedMuxStream(userId, refreshed);
    return refreshed.streamKey;
  }

  const channel = await getChannelByUserId(userId);
  const nextVersion = (channel?.keyVersion ?? 0) + 1;
  await query(
    "UPDATE live_channels SET key_version = $2, stream_key = $3, updated_at = now() WHERE user_id = $1",
    [userId, nextVersion, newStreamKey()],
  );
  return channel?.ingestId ? (obsStreamKey(channel.ingestId, nextVersion) ?? "") : "";
}

export const listAllChannels = cache(async (): Promise<LiveChannel[]> => {
  const result = await query<ChannelRow>(
    `SELECT ${CHANNEL_SELECT}
     FROM live_channels c
     LEFT JOIN live_categories cat ON cat.id = c.category_id
     ORDER BY c.display_name`,
  );
  const rows = await Promise.all(
    result.rows.map(async (row) => withMuxPlaybackId(await ensureIngestId(row))),
  );
  const liveMap = await readLiveRooms(rows.map((row) => row.slug));
  return Promise.all(
    rows.map(async (row) => {
      const live = liveMap.get(row.slug);
      const state = await channelLiveState(row, Boolean(live?.live) && !row.banned);
      return mapChannel(row, state.live, live?.viewers ?? 0, state.muxLive);
    }),
  );
});

export async function setChannelBanned(channelId: string, banned: boolean): Promise<string | null> {
  const result = await query<{ slug: string }>(
    "UPDATE live_channels SET banned = $2, updated_at = now() WHERE id = $1 RETURNING slug",
    [channelId, banned],
  );
  return result.rows[0]?.slug ?? null;
}

export async function isFollowing(userId: string, channelId: string): Promise<boolean> {
  const result = await query(
    "SELECT 1 FROM live_follows WHERE follower_id = $1 AND channel_id = $2",
    [userId, channelId],
  );
  return (result.rowCount ?? 0) > 0;
}

export async function toggleFollow(userId: string, channelId: string): Promise<boolean> {
  if (await isFollowing(userId, channelId)) {
    await query(
      "DELETE FROM live_follows WHERE follower_id = $1 AND channel_id = $2",
      [userId, channelId],
    );
    return false;
  }
  await query(
    "INSERT INTO live_follows (follower_id, channel_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
    [userId, channelId],
  );
  return true;
}

export const listFollowedChannels = cache(async (userId: string): Promise<LiveChannel[]> => {
  const result = await query<ChannelRow>(
    `SELECT ${CHANNEL_SELECT}
     FROM live_follows f
     JOIN live_channels c ON c.id = f.channel_id
     LEFT JOIN live_categories cat ON cat.id = c.category_id
     WHERE f.follower_id = $1 AND c.banned = FALSE
     ORDER BY c.display_name`,
    [userId],
  );
  const channels = await withLiveState(result.rows);
  return channels.sort((a, b) => Number(b.live) - Number(a.live));
});

export async function followerCount(channelId: string): Promise<number> {
  const result = await query<{ count: string }>(
    "SELECT count(*)::text AS count FROM live_follows WHERE channel_id = $1",
    [channelId],
  );
  return Number(result.rows[0]?.count ?? 0);
}
