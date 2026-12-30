import {
  CREATOR_PROGRAM,
  creatorShareOre,
} from "@/lib/creator-program";
import { followerCount } from "@/lib/channels";
import { query, withTransaction } from "@/lib/db";

export type MonetizationStatus = "none" | "applied" | "approved" | "rejected";

export type EligibilityProgress = {
  followers: number;
  streamDays: number;
  averageViewers: number;
  followersRequired: number;
  streamDaysRequired: number;
  averageViewersRequired: number;
  followersMet: boolean;
  streamDaysMet: boolean;
  averageViewersMet: boolean;
  eligible: boolean;
};

export type ChannelMonetization = {
  channelId: string;
  userId: string;
  slug: string;
  displayName: string;
  status: MonetizationStatus;
  appliedAt: Date | null;
  approvedAt: Date | null;
};

export type CreatorApplication = {
  id: string;
  channelId: string;
  userId: string;
  slug: string;
  displayName: string;
  email: string;
  status: "pending" | "approved" | "rejected";
  followers: number;
  streamDays: number;
  avgViewers: number;
  createdAt: Date;
};

export type CreatorEarnings = {
  subscriptionOre: number;
  adOre: number;
  totalOre: number;
  subscriberCount: number;
};

function asStatus(value: string | null | undefined): MonetizationStatus {
  if (value === "applied" || value === "approved" || value === "rejected") {
    return value;
  }
  return "none";
}

export async function getChannelMonetization(
  channelId: string,
): Promise<ChannelMonetization | null> {
  const result = await query<{
    id: string;
    user_id: string;
    slug: string;
    display_name: string;
    monetization_status: string;
    monetization_applied_at: Date | null;
    monetization_approved_at: Date | null;
  }>(
    `SELECT id::text, user_id::text, slug, display_name, monetization_status,
            monetization_applied_at, monetization_approved_at
     FROM live_channels WHERE id = $1`,
    [channelId],
  );
  const row = result.rows[0];
  if (!row) {
    return null;
  }
  return {
    channelId: row.id,
    userId: row.user_id,
    slug: row.slug,
    displayName: row.display_name,
    status: asStatus(row.monetization_status),
    appliedAt: row.monetization_applied_at,
    approvedAt: row.monetization_approved_at,
  };
}

export async function getChannelMonetizationBySlug(
  slug: string,
): Promise<ChannelMonetization | null> {
  const result = await query<{ id: string }>(
    "SELECT id::text FROM live_channels WHERE slug = $1",
    [slug],
  );
  const id = result.rows[0]?.id;
  return id ? getChannelMonetization(id) : null;
}

export async function getEligibilityProgress(
  channelId: string,
): Promise<EligibilityProgress> {
  const followers = await followerCount(channelId);
  const days = await query<{ count: string }>(
    `SELECT count(DISTINCT (started_at AT TIME ZONE $2)::date)::text AS count
     FROM stream_sessions
     WHERE channel_id = $1
       AND EXTRACT(EPOCH FROM (COALESCE(ended_at, now()) - started_at)) >= $3`,
    [channelId, CREATOR_PROGRAM.timeZone, CREATOR_PROGRAM.minSessionSeconds],
  );
  const average = await query<{ avg: string | null }>(
    `SELECT AVG(s.viewers)::text AS avg
     FROM stream_viewer_samples s
     JOIN stream_sessions sess ON sess.id = s.session_id
     WHERE sess.channel_id = $1
       AND EXTRACT(EPOCH FROM (COALESCE(sess.ended_at, now()) - sess.started_at)) >= $2`,
    [channelId, CREATOR_PROGRAM.minSessionSeconds],
  );

  const streamDays = Number(days.rows[0]?.count ?? 0);
  const averageViewers = Number(average.rows[0]?.avg ?? 0);
  const followersMet = followers >= CREATOR_PROGRAM.followersRequired;
  const streamDaysMet = streamDays >= CREATOR_PROGRAM.streamDaysRequired;
  const averageViewersMet =
    averageViewers >= CREATOR_PROGRAM.averageViewersRequired;

  return {
    followers,
    streamDays,
    averageViewers,
    followersRequired: CREATOR_PROGRAM.followersRequired,
    streamDaysRequired: CREATOR_PROGRAM.streamDaysRequired,
    averageViewersRequired: CREATOR_PROGRAM.averageViewersRequired,
    followersMet,
    streamDaysMet,
    averageViewersMet,
    eligible: followersMet && streamDaysMet && averageViewersMet,
  };
}

export async function applyForCreatorProgram(userId: string): Promise<void> {
  await withTransaction(async (client) => {
    const channel = await client.query<{
      id: string;
      monetization_status: string;
    }>(
      `SELECT id::text, monetization_status
       FROM live_channels WHERE user_id = $1 FOR UPDATE`,
      [userId],
    );
    const row = channel.rows[0];
    if (!row) {
      throw new Error("Kanalen saknas.");
    }
    const status = asStatus(row.monetization_status);
    if (status === "applied") {
      throw new Error("Ansökan väntar redan på granskning.");
    }
    if (status === "approved") {
      throw new Error("Kanalen är redan godkänd.");
    }
  });

  const channel = await query<{ id: string }>(
    "SELECT id::text FROM live_channels WHERE user_id = $1",
    [userId],
  );
  const channelId = channel.rows[0]?.id;
  if (!channelId) {
    throw new Error("Kanalen saknas.");
  }

  const progress = await getEligibilityProgress(channelId);
  if (!progress.eligible) {
    throw new Error("Kanalen uppfyller inte kraven än.");
  }

  await withTransaction(async (client) => {
    const locked = await client.query<{ monetization_status: string }>(
      "SELECT monetization_status FROM live_channels WHERE id = $1 FOR UPDATE",
      [channelId],
    );
    const status = asStatus(locked.rows[0]?.monetization_status);
    if (status === "applied" || status === "approved") {
      throw new Error("Ansökan kan inte skickas igen.");
    }

    await client.query(
      `INSERT INTO creator_applications (
         channel_id, user_id, status, followers, stream_days, avg_viewers
       ) VALUES ($1, $2, 'pending', $3, $4, $5)`,
      [
        channelId,
        userId,
        progress.followers,
        progress.streamDays,
        progress.averageViewers,
      ],
    );
    await client.query(
      `UPDATE live_channels
       SET monetization_status = 'applied',
           monetization_applied_at = now(),
           updated_at = now()
       WHERE id = $1`,
      [channelId],
    );
  });
}

export async function listPendingCreatorApplications(): Promise<
  CreatorApplication[]
> {
  const result = await query<{
    id: string;
    channel_id: string;
    user_id: string;
    slug: string;
    display_name: string;
    email: string;
    status: "pending" | "approved" | "rejected";
    followers: number;
    stream_days: number;
    avg_viewers: number;
    created_at: Date;
  }>(
    `SELECT a.id::text, a.channel_id::text, a.user_id::text, c.slug, c.display_name,
            u.email, a.status, a.followers, a.stream_days, a.avg_viewers, a.created_at
     FROM creator_applications a
     JOIN live_channels c ON c.id = a.channel_id
     JOIN users u ON u.id = a.user_id
     WHERE a.status = 'pending'
     ORDER BY a.created_at ASC`,
  );
  return result.rows.map((row) => ({
    id: row.id,
    channelId: row.channel_id,
    userId: row.user_id,
    slug: row.slug,
    displayName: row.display_name,
    email: row.email,
    status: row.status,
    followers: row.followers,
    streamDays: row.stream_days,
    avgViewers: Number(row.avg_viewers),
    createdAt: row.created_at,
  }));
}

export async function reviewCreatorApplication(input: {
  applicationId: string;
  adminUserId: string;
  decision: "approved" | "rejected";
}): Promise<void> {
  if (input.decision === "approved") {
    const pending = await query<{ channel_id: string }>(
      "SELECT channel_id::text FROM creator_applications WHERE id = $1 AND status = 'pending'",
      [input.applicationId],
    );
    const channelId = pending.rows[0]?.channel_id;
    if (!channelId) {
      throw new Error("Ansökan kan inte granskas.");
    }
    const progress = await getEligibilityProgress(channelId);
    if (!progress.eligible) {
      throw new Error("Kanalen uppfyller inte längre kraven.");
    }
  }

  await withTransaction(async (client) => {
    const application = await client.query<{
      id: string;
      channel_id: string;
      status: string;
    }>(
      `SELECT id::text, channel_id::text, status
       FROM creator_applications WHERE id = $1 FOR UPDATE`,
      [input.applicationId],
    );
    const row = application.rows[0];
    if (!row || row.status !== "pending") {
      throw new Error("Ansökan kan inte granskas.");
    }

    await client.query(
      `UPDATE creator_applications
       SET status = $2, reviewed_by = $3, reviewed_at = now()
       WHERE id = $1`,
      [row.id, input.decision, input.adminUserId],
    );
    await client.query(
      `UPDATE live_channels
       SET monetization_status = $2,
           monetization_approved_at = CASE WHEN $2 = 'approved' THEN now() ELSE monetization_approved_at END,
           updated_at = now()
       WHERE id = $1`,
      [row.channel_id, input.decision],
    );
  });
}

export async function getCreatorEarnings(
  userId: string,
): Promise<CreatorEarnings> {
  const totals = await query<{ kind: string; amount: string }>(
    `SELECT kind, COALESCE(SUM(amount_ore), 0)::text AS amount
     FROM creator_earnings_ledger
     WHERE creator_user_id = $1
     GROUP BY kind`,
    [userId],
  );
  let subscriptionOre = 0;
  let adOre = 0;
  for (const row of totals.rows) {
    if (row.kind === "subscription") {
      subscriptionOre = Number(row.amount);
    }
    if (row.kind === "ad") {
      adOre = Number(row.amount);
    }
  }

  const subscribers = await query<{ count: string }>(
    `SELECT count(*)::text AS count
     FROM channel_subscriptions
     WHERE creator_user_id = $1 AND status IN ('active', 'trialing')`,
    [userId],
  );

  return {
    subscriptionOre,
    adOre,
    totalOre: subscriptionOre + adOre,
    subscriberCount: Number(subscribers.rows[0]?.count ?? 0),
  };
}

export async function recordCreatorEarning(input: {
  creatorUserId: string;
  channelId: string;
  kind: "subscription" | "ad";
  amountOre: number;
  stripeInvoiceId?: string | null;
  stripeEventId?: string | null;
  note?: string | null;
}): Promise<boolean> {
  if (input.amountOre <= 0) {
    return false;
  }
  const result = await query(
    `INSERT INTO creator_earnings_ledger (
       creator_user_id, channel_id, kind, amount_ore, stripe_invoice_id, stripe_event_id, note
     ) VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (stripe_invoice_id) DO NOTHING`,
    [
      input.creatorUserId,
      input.channelId,
      input.kind,
      input.amountOre,
      input.stripeInvoiceId ?? null,
      input.stripeEventId ?? null,
      input.note ?? null,
    ],
  );
  return (result.rowCount ?? 0) > 0;
}

export { creatorShareOre };
