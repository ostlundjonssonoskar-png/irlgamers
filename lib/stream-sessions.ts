import { CREATOR_PROGRAM, isBroadcasterIdentity } from "@/lib/creator-program";
import { query, withTransaction } from "@/lib/db";

type ChannelRef = {
  id: string;
  user_id: string;
};

type SessionRow = {
  id: string;
  started_at: Date;
  last_sampled_at: Date | null;
};

async function channelBySlug(slug: string): Promise<ChannelRef | null> {
  const result = await query<ChannelRef>(
    "SELECT id::text, user_id::text FROM live_channels WHERE slug = $1",
    [slug],
  );
  return result.rows[0] ?? null;
}

function qualifiedIdentities(
  identities: string[],
  ownerUserId: string,
  channelId: string,
): string[] {
  const unique = new Set<string>();
  for (const identity of identities) {
    if (!isBroadcasterIdentity(identity, ownerUserId, channelId)) {
      unique.add(identity);
    }
  }
  return [...unique];
}

async function closeOpenSession(channelId: string): Promise<void> {
  await query(
    `UPDATE stream_sessions
     SET ended_at = now(),
         avg_viewers = CASE
           WHEN sample_count > 0 THEN viewer_sum::float / sample_count
           ELSE 0
         END
     WHERE channel_id = $1 AND ended_at IS NULL`,
    [channelId],
  );
}

async function openSession(channelId: string): Promise<SessionRow> {
  const existing = await query<SessionRow>(
    `SELECT id::text, started_at, last_sampled_at
     FROM stream_sessions
     WHERE channel_id = $1 AND ended_at IS NULL`,
    [channelId],
  );
  if (existing.rows[0]) {
    return existing.rows[0];
  }

  try {
    const created = await query<SessionRow>(
      `INSERT INTO stream_sessions (channel_id)
       VALUES ($1)
       RETURNING id::text, started_at, last_sampled_at`,
      [channelId],
    );
    return created.rows[0];
  } catch {
    const raced = await query<SessionRow>(
      `SELECT id::text, started_at, last_sampled_at
       FROM stream_sessions
       WHERE channel_id = $1 AND ended_at IS NULL`,
      [channelId],
    );
    if (!raced.rows[0]) {
      throw new Error("Kunde inte starta sändningssessionen.");
    }
    return raced.rows[0];
  }
}

async function recordPresenceAndSample(
  session: SessionRow,
  identities: string[],
): Promise<void> {
  await withTransaction(async (client) => {
    for (const identity of identities) {
      await client.query(
        `INSERT INTO stream_viewer_presence (session_id, identity, first_seen_at, last_seen_at)
         VALUES ($1, $2, now(), now())
         ON CONFLICT (session_id, identity)
         DO UPDATE SET last_seen_at = now()`,
        [session.id, identity],
      );
    }

    const counted = await client.query<{ count: string }>(
      `SELECT count(*)::text AS count
       FROM stream_viewer_presence
       WHERE session_id = $1
         AND identity = ANY($2::text[])
         AND first_seen_at <= now() - ($3::int * interval '1 second')
         AND last_seen_at >= now() - ($4::int * interval '1 second')`,
      [
        session.id,
        identities,
        CREATOR_PROGRAM.minViewerPresenceSeconds,
        CREATOR_PROGRAM.presenceStaleSeconds,
      ],
    );
    const viewers = Number(counted.rows[0]?.count ?? 0);

    const sessionAge = await client.query<{ ready: boolean }>(
      `SELECT started_at <= now() - ($2::int * interval '1 second') AS ready
       FROM stream_sessions WHERE id = $1`,
      [session.id, CREATOR_PROGRAM.minViewerPresenceSeconds],
    );
    if (!sessionAge.rows[0]?.ready) {
      return;
    }

    const due = await client.query<{ due: boolean }>(
      `SELECT last_sampled_at IS NULL
              OR last_sampled_at <= now() - ($2::int * interval '1 second') AS due
       FROM stream_sessions WHERE id = $1`,
      [session.id, CREATOR_PROGRAM.sampleIntervalSeconds],
    );
    if (!due.rows[0]?.due) {
      return;
    }

    await client.query(
      `INSERT INTO stream_viewer_samples (session_id, viewers) VALUES ($1, $2)`,
      [session.id, viewers],
    );
    await client.query(
      `UPDATE stream_sessions
       SET sample_count = sample_count + 1,
           viewer_sum = viewer_sum + $2,
           peak_viewers = GREATEST(peak_viewers, $2),
           avg_viewers = (viewer_sum + $2)::float / (sample_count + 1),
           last_sampled_at = now()
       WHERE id = $1`,
      [session.id, viewers],
    );
  });
}

export async function syncStreamSession(input: {
  slug: string;
  live: boolean;
  viewerIdentities: string[];
}): Promise<void> {
  const channel = await channelBySlug(input.slug);
  if (!channel) {
    return;
  }

  if (!input.live) {
    await closeOpenSession(channel.id);
    return;
  }

  const session = await openSession(channel.id);
  const identities = qualifiedIdentities(
    input.viewerIdentities,
    channel.user_id,
    channel.id,
  );
  await recordPresenceAndSample(session, identities);
}

export async function closeStreamSessionBySlug(slug: string): Promise<void> {
  const channel = await channelBySlug(slug);
  if (!channel) {
    return;
  }
  await closeOpenSession(channel.id);
}

export async function closeOfflineStreamSessions(slugs: string[]): Promise<void> {
  if (slugs.length === 0) {
    return;
  }

  await query(
    `UPDATE stream_sessions AS s
     SET ended_at = now(),
         avg_viewers = CASE
           WHEN s.sample_count > 0 THEN s.viewer_sum::float / s.sample_count
           ELSE 0
         END
     FROM live_channels AS c
     WHERE s.channel_id = c.id
       AND s.ended_at IS NULL
       AND c.slug = ANY($1::text[])`,
    [slugs],
  );
}
