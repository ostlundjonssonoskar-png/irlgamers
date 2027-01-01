import { AccessToken, RoomServiceClient, TrackSource } from "livekit-server-sdk";
import { query } from "@/lib/db";
import { closeOfflineStreamSessions, syncStreamSession } from "@/lib/stream-sessions";

export type LiveRoomState = {
  live: boolean;
  viewers: number;
};

type InspectedRoom = LiveRoomState & {
  viewerIdentities: string[];
};

function trim(value: string | undefined): string | null {
  const next = value?.trim();
  return next || null;
}

export function livekitUrl(): string | null {
  return trim(process.env.LIVEKIT_URL);
}

export function livekitConfigured(): boolean {
  return Boolean(livekitUrl() && trim(process.env.LIVEKIT_API_KEY) && trim(process.env.LIVEKIT_API_SECRET));
}

export function livekitHttpUrl(): string | null {
  const url = livekitUrl();
  if (!url) {
    return null;
  }
  return url.replace(/^ws/i, "http");
}

export function livekitWhipUrl(): string | null {
  const base = livekitHttpUrl();
  return base ? `${base.replace(/\/$/, "")}/whip/v1` : null;
}

function roomClient(): RoomServiceClient | null {
  const host = livekitHttpUrl();
  const key = trim(process.env.LIVEKIT_API_KEY);
  const secret = trim(process.env.LIVEKIT_API_SECRET);
  if (!host || !key || !secret) {
    return null;
  }
  return new RoomServiceClient(host, key, secret);
}

function isPublisher(participant: {
  permission?: { canPublish?: boolean };
  tracks?: Array<{ source?: TrackSource | number }>;
}): boolean {
  if (participant.permission?.canPublish) {
    return true;
  }
  return (participant.tracks ?? []).some((track) => track.source !== undefined);
}

function inspectParticipants(
  participants: Array<{
    identity?: string;
    permission?: { canPublish?: boolean };
    tracks?: Array<{ source?: TrackSource | number }>;
  }>,
): InspectedRoom {
  const publishers = participants.filter((participant) => isPublisher(participant));
  const viewerIdentities = participants
    .filter((participant) => !isPublisher(participant))
    .map((participant) => participant.identity?.trim() ?? "")
    .filter(Boolean);
  return {
    live: publishers.length > 0,
    viewers: viewerIdentities.length,
    viewerIdentities,
  };
}

export async function createLivekitToken(input: {
  room: string;
  identity: string;
  name: string;
  publish: boolean;
}): Promise<string | null> {
  const key = trim(process.env.LIVEKIT_API_KEY);
  const secret = trim(process.env.LIVEKIT_API_SECRET);
  if (!key || !secret || !livekitUrl()) {
    return null;
  }
  const token = new AccessToken(key, secret, {
    identity: input.identity,
    name: input.name,
    ttl: input.publish ? "6h" : "6h",
  });
  token.addGrant({
    roomJoin: true,
    room: input.room,
    canPublish: input.publish,
    canSubscribe: true,
    canPublishData: false,
  });
  return token.toJwt();
}

export async function readLiveRooms(slugs: string[]): Promise<Map<string, LiveRoomState>> {
  const states = new Map<string, LiveRoomState>();
  const client = roomClient();
  if (!client || slugs.length === 0) {
    return states;
  }

  try {
    const rooms = await client.listRooms(slugs);
    await Promise.all(
      rooms.map(async (room) => {
        const participants = await client.listParticipants(room.name);
        const inspected = inspectParticipants(participants);
        states.set(room.name, { live: inspected.live, viewers: inspected.viewers });
        await syncStreamSession({
          slug: room.name,
          live: inspected.live,
          viewerIdentities: inspected.viewerIdentities,
        }).catch(() => undefined);
      }),
    );
    await persistLiveRooms(slugs, states);
    await closeOfflineStreamSessions(slugs.filter((slug) => !states.has(slug))).catch(
      () => undefined,
    );
  } catch {
    const cached = await query<{ slug: string; is_live: boolean; viewer_count: number }>(
      "SELECT slug, is_live, viewer_count FROM live_channels WHERE slug = ANY($1::text[])",
      [slugs],
    ).catch(() => ({ rows: [] as Array<{ slug: string; is_live: boolean; viewer_count: number }> }));
    for (const row of cached.rows) {
      states.set(row.slug, { live: row.is_live, viewers: row.viewer_count });
    }
  }
  return states;
}

async function persistLiveRooms(slugs: string[], states: Map<string, LiveRoomState>): Promise<void> {
  if (slugs.length === 0) {
    return;
  }

  const liveFlags = slugs.map((slug) => Boolean(states.get(slug)?.live));
  const viewers = slugs.map((slug) => states.get(slug)?.viewers ?? 0);
  await query(
    `UPDATE live_channels AS c
     SET is_live = v.live, viewer_count = v.viewers
     FROM unnest($1::text[], $2::boolean[], $3::int[]) AS v(slug, live, viewers)
     WHERE c.slug = v.slug
       AND (c.is_live IS DISTINCT FROM v.live OR c.viewer_count IS DISTINCT FROM v.viewers)`,
    [slugs, liveFlags, viewers],
  ).catch(() => undefined);
}

export async function setRoomLiveState(
  slug: string,
  live: boolean,
  viewers: number,
  viewerIdentities: string[] = [],
): Promise<void> {
  await query(
    "UPDATE live_channels SET is_live = $2, viewer_count = $3 WHERE slug = $1",
    [slug, live, Math.max(0, viewers)],
  );
  await syncStreamSession({
    slug,
    live,
    viewerIdentities,
  }).catch(() => undefined);
}

export async function refreshRoomLiveState(slug: string): Promise<void> {
  const client = roomClient();
  if (!client) {
    return;
  }
  try {
    const participants = await client.listParticipants(slug);
    const inspected = inspectParticipants(participants);
    await setRoomLiveState(
      slug,
      inspected.live,
      inspected.viewers,
      inspected.viewerIdentities,
    );
  } catch {
    await setRoomLiveState(slug, false, 0);
  }
}

export async function stopLiveRoom(slug: string): Promise<void> {
  const client = roomClient();
  if (client) {
    await client.deleteRoom(slug).catch(() => undefined);
  }
  await setRoomLiveState(slug, false, 0);
}

export function livekitErrorMessage(error: unknown): string {
  const text = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  if (text.includes("quota") || text.includes("limit") || text.includes("429") || text.includes("resource exhausted")) {
    return "LiveKit-kvoten är slut. Försök igen senare.";
  }
  return "Mediaservern kunde inte nås.";
}
