import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  creatorShareOre,
  paidChannelSubscriptionsEnabled,
  CREATOR_PROGRAM,
} from "../lib/creator-program";
import {
  creditChannelSubscriptionInvoice,
  upsertChannelSubscription,
} from "../lib/channel-subscriptions";
import { ensureChannelForUser } from "../lib/channels";
import { query } from "../lib/db";
import {
  applyForCreatorProgram,
  getCreatorEarnings,
  getEligibilityProgress,
  reviewCreatorApplication,
} from "../lib/monetization";
import { hashPassword } from "../lib/password";
import { syncStreamSession } from "../lib/stream-sessions";

function loadLocalEnv() {
  try {
    const text = readFileSync(resolve(process.cwd(), ".env.local"), "utf8");
    for (const line of text.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) {
        continue;
      }
      const index = trimmed.indexOf("=");
      const key = trimmed.slice(0, index);
      const value = trimmed.slice(index + 1);
      if (!process.env[key]) {
        process.env[key] = value;
      }
    }
  } catch {
    // Tests can also run with DATABASE_URL already in the environment.
  }
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

async function createUser(email: string): Promise<string> {
  const result = await query<{ id: string }>(
    `INSERT INTO users (email, password_hash)
     VALUES ($1, $2)
     RETURNING id::text`,
    [email, await hashPassword("test-password-123")],
  );
  return result.rows[0].id;
}

async function main() {
  loadLocalEnv();
  assert(process.env.DATABASE_URL, "DATABASE_URL saknas");
  delete process.env.ENABLE_PAID_CHANNEL_SUBSCRIPTIONS;
  delete process.env.LIVEKIT_URL;
  delete process.env.LIVEKIT_API_KEY;
  delete process.env.LIVEKIT_API_SECRET;

  assert(
    paidChannelSubscriptionsEnabled() === false,
    "Betalflaggan ska vara av som standard",
  );
  assert(creatorShareOre(4900) === 2450, "50 % av 49 kr ska bli 24,50 kr");
  assert(CREATOR_PROGRAM.channelSubPriceOre === 4900, "Standardpris ska vara 49 kr");

  const stamp = Date.now();
  const creatorId = await createUser(`creator-${stamp}@example.com`);
  const adminId = await createUser(`admin-${stamp}@example.com`);
  await query("UPDATE users SET is_admin = TRUE WHERE id = $1", [adminId]);
  const channel = await ensureChannelForUser(creatorId, `skap${stamp}`.slice(0, 24));

  let progress = await getEligibilityProgress(channel.id);
  assert(!progress.eligible, "Ny kanal ska inte vara behörig");

  let applyFailed = false;
  try {
    await applyForCreatorProgram(creatorId);
  } catch {
    applyFailed = true;
  }
  assert(applyFailed, "Ansökan ska stoppas när kraven inte är uppfyllda");

  await syncStreamSession({
    slug: channel.slug,
    live: true,
    viewerIdentities: [
      `publisher-${channel.id}`,
      `viewer-user-${creatorId}`,
      "viewer-early",
    ],
  });
  const open = await query<{ id: string }>(
    "SELECT id::text FROM stream_sessions WHERE channel_id = $1 AND ended_at IS NULL",
    [channel.id],
  );
  assert(open.rows[0], "Livesändning ska starta en session");
  const earlySamples = await query<{ count: string }>(
    "SELECT count(*)::text AS count FROM stream_viewer_samples WHERE session_id = $1",
    [open.rows[0].id],
  );
  assert(
    Number(earlySamples.rows[0].count) === 0,
    "Nya tittare och korta sessioner ska inte ge sampel direkt",
  );

  await query(
    `UPDATE stream_sessions
     SET started_at = now() - interval '2 minutes'
     WHERE id = $1`,
    [open.rows[0].id],
  );
  await query(
    `UPDATE stream_viewer_presence
     SET first_seen_at = now() - interval '2 minutes'
     WHERE session_id = $1`,
    [open.rows[0].id],
  );
  await syncStreamSession({
    slug: channel.slug,
    live: true,
    viewerIdentities: [
      `publisher-${channel.id}`,
      `viewer-user-${creatorId}`,
      "viewer-early",
    ],
  });
  const sample = await query<{ viewers: number }>(
    "SELECT viewers FROM stream_viewer_samples WHERE session_id = $1 ORDER BY id DESC LIMIT 1",
    [open.rows[0].id],
  );
  assert(sample.rows[0]?.viewers === 1, "Sändaren ska inte räknas som tittare");

  await syncStreamSession({
    slug: channel.slug,
    live: false,
    viewerIdentities: [],
  });
  await query(
    `UPDATE stream_sessions
     SET started_at = now() - interval '20 minutes',
         ended_at = now() - interval '5 minutes'
     WHERE id = $1`,
    [open.rows[0].id],
  );

  const followerIds: string[] = [];
  for (let i = 0; i < 50; i += 1) {
    followerIds.push(await createUser(`foljare-${stamp}-${i}@example.com`));
  }
  for (const followerId of followerIds) {
    await query(
      "INSERT INTO live_follows (follower_id, channel_id) VALUES ($1, $2)",
      [followerId, channel.id],
    );
  }

  for (let day = 1; day <= 2; day += 1) {
    const session = await query<{ id: string }>(
      `INSERT INTO stream_sessions (channel_id, started_at, ended_at, sample_count, viewer_sum, avg_viewers, peak_viewers)
       VALUES ($1, now() - ($2::int * interval '1 day') - interval '40 minutes',
               now() - ($2::int * interval '1 day'), 1, 45, 45, 45)
       RETURNING id::text`,
      [channel.id, day],
    );
    await query(
      "INSERT INTO stream_viewer_samples (session_id, viewers) VALUES ($1, 45)",
      [session.rows[0].id],
    );
  }
  await query(
    `UPDATE stream_viewer_samples SET viewers = 45 WHERE session_id = $1`,
    [open.rows[0].id],
  );
  await query(
    `UPDATE stream_sessions SET sample_count = 1, viewer_sum = 45, avg_viewers = 45 WHERE id = $1`,
    [open.rows[0].id],
  );

  progress = await getEligibilityProgress(channel.id);
  assert(progress.followers === 50, "50 följare ska räknas");
  assert(progress.streamDays >= 3, "Tre sändningsdagar ska räknas");
  assert(progress.averageViewers >= 45, "Snittet ska nå 45");
  assert(progress.eligible, "Kanalen ska vara behörig");

  await applyForCreatorProgram(creatorId);
  const applied = await query<{ monetization_status: string }>(
    "SELECT monetization_status FROM live_channels WHERE id = $1",
    [channel.id],
  );
  assert(applied.rows[0].monetization_status === "applied", "Status ska vara applied");

  const application = await query<{ id: string }>(
    "SELECT id::text FROM creator_applications WHERE channel_id = $1 AND status = 'pending'",
    [channel.id],
  );
  await reviewCreatorApplication({
    applicationId: application.rows[0].id,
    adminUserId: adminId,
    decision: "approved",
  });
  const approved = await query<{ monetization_status: string }>(
    "SELECT monetization_status FROM live_channels WHERE id = $1",
    [channel.id],
  );
  assert(approved.rows[0].monetization_status === "approved", "Admin ska kunna godkänna");

  const subscriberId = await createUser(`sub-${stamp}@example.com`);
  await upsertChannelSubscription({
    userId: subscriberId,
    channelId: channel.id,
    creatorUserId: creatorId,
    status: "active",
    stripeCustomerId: `cus_test_${stamp}`,
    stripeSubscriptionId: `sub_test_${stamp}`,
    currentPeriodEnd: new Date(Date.now() + 30 * 24 * 3600 * 1000),
    cancelAtPeriodEnd: false,
  });

  const firstCredit = await creditChannelSubscriptionInvoice({
    eventId: `evt_test_${stamp}`,
    eventType: "invoice.paid",
    invoiceId: `in_test_${stamp}`,
    subscriptionId: `sub_test_${stamp}`,
    amountPaidOre: 4900,
  });
  const secondCredit = await creditChannelSubscriptionInvoice({
    eventId: `evt_test_${stamp}`,
    eventType: "invoice.paid",
    invoiceId: `in_test_${stamp}`,
    subscriptionId: `sub_test_${stamp}`,
    amountPaidOre: 4900,
  });
  const duplicateInvoice = await creditChannelSubscriptionInvoice({
    eventId: `evt_test_dup_${stamp}`,
    eventType: "invoice.payment_succeeded",
    invoiceId: `in_test_${stamp}`,
    subscriptionId: `sub_test_${stamp}`,
    amountPaidOre: 4900,
  });
  assert(firstCredit, "Första betalningen ska kreditera kreatören");
  assert(!secondCredit, "Samma Stripe-event ska inte kreditera två gånger");
  assert(!duplicateInvoice, "Samma faktura ska inte kreditera två gånger");

  const earnings = await getCreatorEarnings(creatorId);
  assert(earnings.subscriptionOre === 2450, "Kreatörens andel ska bokföras");
  assert(earnings.adOre === 0, "Reklamintäkter ska vara noll utan annonsnätverk");
  assert(earnings.subscriberCount === 1, "Aktiv prenumerant ska synas");

  const siteSubs = await query<{ count: string }>(
    "SELECT count(*)::text AS count FROM subscriptions WHERE user_id = $1",
    [subscriberId],
  );
  assert(
    Number(siteSubs.rows[0].count) === 0,
    "Kanalprenumerationer ska inte skrivas till sajtens prenumerationstabell",
  );

  console.log("creator program tests passed");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
