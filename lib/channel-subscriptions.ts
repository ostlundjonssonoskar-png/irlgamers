import type Stripe from "stripe";
import {
  CHANNEL_SUB_KIND,
  creatorShareOre,
} from "@/lib/creator-program";
import { query } from "@/lib/db";
import { recordCreatorEarning } from "@/lib/monetization";

export type ChannelSubscriptionRecord = {
  userId: string;
  channelId: string;
  creatorUserId: string;
  status: string;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
};

function periodEndFromStripe(subscription: Stripe.Subscription): Date | null {
  const itemEnd = subscription.items.data[0]?.current_period_end;
  const legacyEnd = (
    subscription as Stripe.Subscription & { current_period_end?: number }
  ).current_period_end;
  const timestamp = itemEnd ?? legacyEnd;
  return timestamp ? new Date(timestamp * 1000) : null;
}

export function isChannelStripeSubscription(
  subscription: Stripe.Subscription,
): boolean {
  return subscription.metadata?.kind === CHANNEL_SUB_KIND;
}

export function isChannelCheckoutSession(
  session: Stripe.Checkout.Session,
): boolean {
  return session.metadata?.kind === CHANNEL_SUB_KIND;
}

export async function getChannelSubscription(
  userId: string,
  channelId: string,
): Promise<ChannelSubscriptionRecord | null> {
  const result = await query<{
    user_id: string;
    channel_id: string;
    creator_user_id: string;
    status: string;
    stripe_customer_id: string | null;
    stripe_subscription_id: string | null;
    current_period_end: Date | null;
    cancel_at_period_end: boolean;
  }>(
    `SELECT user_id::text, channel_id::text, creator_user_id::text, status,
            stripe_customer_id, stripe_subscription_id, current_period_end,
            cancel_at_period_end
     FROM channel_subscriptions
     WHERE user_id = $1 AND channel_id = $2`,
    [userId, channelId],
  );
  const row = result.rows[0];
  if (!row) {
    return null;
  }
  return {
    userId: row.user_id,
    channelId: row.channel_id,
    creatorUserId: row.creator_user_id,
    status: row.status,
    stripeCustomerId: row.stripe_customer_id,
    stripeSubscriptionId: row.stripe_subscription_id,
    currentPeriodEnd: row.current_period_end,
    cancelAtPeriodEnd: row.cancel_at_period_end,
  };
}

export async function getChannelSubscriptionByStripeId(
  subscriptionId: string,
): Promise<ChannelSubscriptionRecord | null> {
  const result = await query<{
    user_id: string;
    channel_id: string;
    creator_user_id: string;
    status: string;
    stripe_customer_id: string | null;
    stripe_subscription_id: string | null;
    current_period_end: Date | null;
    cancel_at_period_end: boolean;
  }>(
    `SELECT user_id::text, channel_id::text, creator_user_id::text, status,
            stripe_customer_id, stripe_subscription_id, current_period_end,
            cancel_at_period_end
     FROM channel_subscriptions
     WHERE stripe_subscription_id = $1`,
    [subscriptionId],
  );
  const row = result.rows[0];
  if (!row) {
    return null;
  }
  return {
    userId: row.user_id,
    channelId: row.channel_id,
    creatorUserId: row.creator_user_id,
    status: row.status,
    stripeCustomerId: row.stripe_customer_id,
    stripeSubscriptionId: row.stripe_subscription_id,
    currentPeriodEnd: row.current_period_end,
    cancelAtPeriodEnd: row.cancel_at_period_end,
  };
}

export function isActiveChannelSubscription(
  subscription: ChannelSubscriptionRecord | null,
): boolean {
  if (!subscription) {
    return false;
  }
  return subscription.status === "active" || subscription.status === "trialing";
}

export async function upsertChannelSubscription(input: {
  userId: string;
  channelId: string;
  creatorUserId: string;
  status: string;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
}): Promise<void> {
  await query(
    `INSERT INTO channel_subscriptions (
       user_id, channel_id, creator_user_id, status, stripe_customer_id,
       stripe_subscription_id, current_period_end, cancel_at_period_end, updated_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8, now())
     ON CONFLICT (user_id, channel_id) DO UPDATE SET
       creator_user_id = EXCLUDED.creator_user_id,
       status = EXCLUDED.status,
       stripe_customer_id = COALESCE(EXCLUDED.stripe_customer_id, channel_subscriptions.stripe_customer_id),
       stripe_subscription_id = COALESCE(EXCLUDED.stripe_subscription_id, channel_subscriptions.stripe_subscription_id),
       current_period_end = EXCLUDED.current_period_end,
       cancel_at_period_end = EXCLUDED.cancel_at_period_end,
       updated_at = now()`,
    [
      input.userId,
      input.channelId,
      input.creatorUserId,
      input.status,
      input.stripeCustomerId,
      input.stripeSubscriptionId,
      input.currentPeriodEnd?.toISOString() ?? null,
      input.cancelAtPeriodEnd,
    ],
  );
}

export async function syncChannelStripeSubscription(
  subscription: Stripe.Subscription,
  fallbackUserId?: string | null,
): Promise<ChannelSubscriptionRecord | null> {
  if (!isChannelStripeSubscription(subscription)) {
    const existing = await getChannelSubscriptionByStripeId(subscription.id);
    if (!existing) {
      return null;
    }
  }

  const customerId =
    typeof subscription.customer === "string"
      ? subscription.customer
      : subscription.customer.id;
  const existing = await getChannelSubscriptionByStripeId(subscription.id);
  const userId =
    fallbackUserId ??
    subscription.metadata.userId ??
    existing?.userId ??
    null;
  const channelId = subscription.metadata.channelId ?? existing?.channelId ?? null;
  const creatorUserId =
    subscription.metadata.creatorUserId ?? existing?.creatorUserId ?? null;

  if (!userId || !channelId || !creatorUserId) {
    return existing;
  }

  await upsertChannelSubscription({
    userId,
    channelId,
    creatorUserId,
    status: subscription.status,
    stripeCustomerId: customerId,
    stripeSubscriptionId: subscription.id,
    currentPeriodEnd: periodEndFromStripe(subscription),
    cancelAtPeriodEnd: subscription.cancel_at_period_end,
  });

  return getChannelSubscription(userId, channelId);
}

export async function creditChannelSubscriptionInvoice(input: {
  eventId: string;
  eventType: string;
  invoiceId: string;
  subscriptionId: string;
  amountPaidOre: number;
}): Promise<boolean> {
  const subscription = await getChannelSubscriptionByStripeId(input.subscriptionId);
  if (!subscription) {
    return false;
  }

  const inserted = await query(
    `INSERT INTO channel_stripe_events (event_id, event_type)
     VALUES ($1, $2)
     ON CONFLICT (event_id) DO NOTHING`,
    [input.eventId, input.eventType],
  );
  if ((inserted.rowCount ?? 0) === 0) {
    return false;
  }

  const share = creatorShareOre(input.amountPaidOre);
  return recordCreatorEarning({
    creatorUserId: subscription.creatorUserId,
    channelId: subscription.channelId,
    kind: "subscription",
    amountOre: share,
    stripeInvoiceId: input.invoiceId,
    stripeEventId: input.eventId,
    note: "Kanalprenumeration",
  });
}
