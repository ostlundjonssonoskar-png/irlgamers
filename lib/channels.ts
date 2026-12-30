import { randomBytes } from "crypto";
import { query } from "@/lib/db";
import { getLivePath, livePathsFor } from "@/lib/mediamtx";
import { mediaPath, obsStreamKey, streamIdForUid } from "@/lib/stream-auth";

export type LiveCategory = {
  id: string;
  slug: string;
  name: string;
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
  live: boolean;
  viewers: number;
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
};

const CHANNEL_SELECT = `
  c.id::text, c.user_id::text, c.slug, c.display_name, c.title,
  c.category_id::text, cat.name AS category_name, cat.slug AS category_slug,
  c.banned, c.stream_key, c.ingest_id, c.key_version
`;

function mapChannel(row: ChannelRow, live = false, viewers = 0): LiveChannel {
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
    live,
    viewers,
  };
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

export async function listCategories(): Promise<LiveCategory[]> {
  const result = await query<{ id: string; slug: string; name: string }>(
    "SELECT id::text, slug, name FROM live_categories ORDER BY sort_order, name",
  );
  return result.rows;
}

export async function getCategoryBySlug(slug: string): Promise<LiveCategory | null> {
  const result = await query<{ id: string; slug: string; name: string }>(
    "SELECT id::text, slug, name FROM live_categories WHERE slug = $1",
    [slug],
  );
  return result.rows[0] ?? null;
}

async function withLiveState(rows: ChannelRow[]): Promise<LiveChannel[]> {
  const ready = await Promise.all(rows.filter((row) => !row.banned).map((row) => ensureIngestId(row)));
  const livePaths = await livePathsFor(
    ready.flatMap((row) => (row.ingest_id ? [mediaPath(row.ingest_id)] : [])),
  );
  const liveMap = new Map(livePaths.map((path) => [path.name, path]));
  return ready.map((row) => {
    const live = row.ingest_id ? liveMap.get(mediaPath(row.ingest_id)) : undefined;
    return mapChannel(row, Boolean(live), live?.readers ?? 0);
  });
}

export async function listLiveChannels(): Promise<LiveChannel[]> {
  const result = await query<ChannelRow>(
    `SELECT ${CHANNEL_SELECT}
     FROM live_channels c
     LEFT JOIN live_categories cat ON cat.id = c.category_id
     WHERE c.banned = FALSE
     ORDER BY c.display_name`,
  );
  const channels = await withLiveState(result.rows);
  return channels.filter((channel) => channel.live);
}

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
  return row ? mapChannel(await ensureIngestId(row)) : null;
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
  const live = channel.ingestId ? await getLivePath(mediaPath(channel.ingestId)) : null;
  return {
    ...channel,
    live: Boolean(live) && !channel.banned,
    viewers: live?.readers ?? 0,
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
  const live = row.ingest_id ? await getLivePath(mediaPath(row.ingest_id)) : null;
  const streamKey = row.ingest_id ? obsStreamKey(row.ingest_id, row.key_version) : null;
  return {
    ...mapChannel(row, Boolean(live), live?.readers ?? 0),
    streamKey: streamKey ?? undefined,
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
               ingest_id, key_version`,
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
  input: { title: string; categoryId: string | null; displayName: string },
): Promise<void> {
  await query(
    `UPDATE live_channels
     SET title = $2, category_id = $3, display_name = $4, updated_at = now()
     WHERE user_id = $1`,
    [userId, input.title, input.categoryId, input.displayName],
  );
}

export async function rotateStreamKey(userId: string): Promise<string> {
  const channel = await getChannelByUserId(userId);
  const nextVersion = (channel?.keyVersion ?? 0) + 1;
  await query(
    "UPDATE live_channels SET key_version = $2, stream_key = $3, updated_at = now() WHERE user_id = $1",
    [userId, nextVersion, newStreamKey()],
  );
  return channel?.ingestId ? (obsStreamKey(channel.ingestId, nextVersion) ?? "") : "";
}

export async function listAllChannels(): Promise<LiveChannel[]> {
  const result = await query<ChannelRow>(
    `SELECT ${CHANNEL_SELECT}
     FROM live_channels c
     LEFT JOIN live_categories cat ON cat.id = c.category_id
     ORDER BY c.display_name`,
  );
  const rows = await Promise.all(result.rows.map((row) => ensureIngestId(row)));
  const livePaths = await livePathsFor(
    rows.flatMap((row) => (row.ingest_id ? [mediaPath(row.ingest_id)] : [])),
  );
  const liveMap = new Map(livePaths.map((path) => [path.name, path]));
  return rows.map((row) => {
    const live = row.ingest_id ? liveMap.get(mediaPath(row.ingest_id)) : undefined;
    return mapChannel(row, Boolean(live) && !row.banned, live?.readers ?? 0);
  });
}

export async function setChannelBanned(channelId: string, banned: boolean): Promise<string | null> {
  const result = await query<{ ingest_id: string | null }>(
    "UPDATE live_channels SET banned = $2, updated_at = now() WHERE id = $1 RETURNING ingest_id",
    [channelId, banned],
  );
  const ingestId = result.rows[0]?.ingest_id;
  return ingestId ? mediaPath(ingestId) : null;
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

export async function listFollowedChannels(userId: string): Promise<LiveChannel[]> {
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
}

export async function followerCount(channelId: string): Promise<number> {
  const result = await query<{ count: string }>(
    "SELECT count(*)::text AS count FROM live_follows WHERE channel_id = $1",
    [channelId],
  );
  return Number(result.rows[0]?.count ?? 0);
}
