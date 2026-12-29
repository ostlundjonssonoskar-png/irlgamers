import type Stripe from "stripe";
import { query } from "@/lib/db";
import {
  getPlan,
  isBillingInterval,
  isPlanId,
  planFromLookupKey,
  type BillingInterval,
  type PlanId,
} from "@/lib/plans";
import { getStripe } from "@/lib/stripe";

export type SubscriptionRecord = {
  userId: string;
  plan: PlanId;
  interval: BillingInterval;
  status: string;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
};

type SubscriptionRow = {
  user_id: string;
  plan: string;
  billing_interval: string;
  status: string;
  current_period_end: Date | null;
  cancel_at_period_end: boolean;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
};

const ACTIVE_STATUSES = new Set(["active", "trialing"]);

function mapRow(row: SubscriptionRow): SubscriptionRecord | null {
  if (!isPlanId(row.plan) || !isBillingInterval(row.billing_interval)) {
    return null;
  }
  return {
    userId: row.user_id,
    plan: row.plan,
    interval: row.billing_interval,
    status: row.status,
    currentPeriodEnd: row.current_period_end,
    cancelAtPeriodEnd: row.cancel_at_period_end,
    stripeCustomerId: row.stripe_customer_id,
    stripeSubscriptionId: row.stripe_subscription_id,
  };
}

export function isActiveSubscription(
  subscription: SubscriptionRecord | null,
): boolean {
  if (!subscription) {
    return false;
  }
  if (!ACTIVE_STATUSES.has(subscription.status)) {
    return false;
  }
  if (
    subscription.currentPeriodEnd &&
    subscription.currentPeriodEnd.getTime() < Date.now() &&
    subscription.cancelAtPeriodEnd
  ) {
    return false;
  }
  return true;
}

export async function getSubscriptionForUser(
  userId: string,
): Promise<SubscriptionRecord | null> {
  const result = await query<SubscriptionRow>(
    `SELECT user_id::text, plan, billing_interval, status, current_period_end,
            cancel_at_period_end, stripe_customer_id, stripe_subscription_id
     FROM subscriptions WHERE user_id = $1`,
    [userId],
  );
  return result.rows[0] ? mapRow(result.rows[0]) : null;
}

export async function getSubscriptionByCustomerId(
  customerId: string,
): Promise<SubscriptionRecord | null> {
  const result = await query<SubscriptionRow>(
    `SELECT user_id::text, plan, billing_interval, status, current_period_end,
            cancel_at_period_end, stripe_customer_id, stripe_subscription_id
     FROM subscriptions WHERE stripe_customer_id = $1`,
    [customerId],
  );
  return result.rows[0] ? mapRow(result.rows[0]) : null;
}

export async function getSubscriptionByStripeId(
  subscriptionId: string,
): Promise<SubscriptionRecord | null> {
  const result = await query<SubscriptionRow>(
    `SELECT user_id::text, plan, billing_interval, status, current_period_end,
            cancel_at_period_end, stripe_customer_id, stripe_subscription_id
     FROM subscriptions WHERE stripe_subscription_id = $1`,
    [subscriptionId],
  );
  return result.rows[0] ? mapRow(result.rows[0]) : null;
}

function periodEndFromStripe(subscription: Stripe.Subscription): Date | null {
  const itemEnd = subscription.items.data[0]?.current_period_end;
  const legacyEnd = (
    subscription as Stripe.Subscription & { current_period_end?: number }
  ).current_period_end;
  const timestamp = itemEnd ?? legacyEnd;
  return timestamp ? new Date(timestamp * 1000) : null;
}

function planFromStripeSubscription(subscription: Stripe.Subscription): {
  planId: PlanId;
  interval: BillingInterval;
} | null {
  const price = subscription.items.data[0]?.price;
  const fromLookup = planFromLookupKey(price?.lookup_key);
  if (fromLookup) {
    return fromLookup;
  }
  const planId = subscription.metadata.planId;
  const interval = subscription.metadata.interval;
  if (planId && interval && isPlanId(planId) && isBillingInterval(interval)) {
    return { planId, interval };
  }
  return null;
}

export async function upsertSubscription(input: {
  userId: string;
  plan: PlanId;
  interval: BillingInterval;
  status: string;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
}): Promise<void> {
  await query(
    `INSERT INTO subscriptions (
       user_id, plan, billing_interval, status, current_period_end,
       cancel_at_period_end, stripe_customer_id, stripe_subscription_id, updated_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8, now())
     ON CONFLICT (user_id) DO UPDATE SET
       plan = EXCLUDED.plan,
       billing_interval = EXCLUDED.billing_interval,
       status = EXCLUDED.status,
       current_period_end = EXCLUDED.current_period_end,
       cancel_at_period_end = EXCLUDED.cancel_at_period_end,
       stripe_customer_id = COALESCE(EXCLUDED.stripe_customer_id, subscriptions.stripe_customer_id),
       stripe_subscription_id = COALESCE(EXCLUDED.stripe_subscription_id, subscriptions.stripe_subscription_id),
       updated_at = now()`,
    [
      input.userId,
      input.plan,
      input.interval,
      input.status,
      input.currentPeriodEnd?.toISOString() ?? null,
      input.cancelAtPeriodEnd,
      input.stripeCustomerId,
      input.stripeSubscriptionId,
    ],
  );
}

export async function syncStripeSubscription(
  subscription: Stripe.Subscription,
  fallbackUserId?: string | null,
): Promise<void> {
  const mapped = planFromStripeSubscription(subscription);
  if (!mapped) {
    return;
  }

  const customerId =
    typeof subscription.customer === "string"
      ? subscription.customer
      : subscription.customer.id;

  const existing =
    (await getSubscriptionByStripeId(subscription.id)) ??
    (await getSubscriptionByCustomerId(customerId));

  const userId =
    fallbackUserId ??
    subscription.metadata.userId ??
    existing?.userId ??
    null;

  if (!userId) {
    return;
  }

  await upsertSubscription({
    userId,
    plan: mapped.planId,
    interval: mapped.interval,
    status: subscription.status,
    currentPeriodEnd: periodEndFromStripe(subscription),
    cancelAtPeriodEnd: subscription.cancel_at_period_end,
    stripeCustomerId: customerId,
    stripeSubscriptionId: subscription.id,
  });
}

export async function syncCheckoutSession(
  sessionId: string,
  userId: string,
): Promise<void> {
  const stripe = getStripe();
  const session = await stripe.checkout.sessions.retrieve(sessionId, {
    expand: ["subscription"],
  });

  const sessionUserId =
    session.client_reference_id ?? session.metadata?.userId ?? null;
  if (sessionUserId && sessionUserId !== userId) {
    throw new Error("Betalningen tillhör ett annat konto.");
  }

  const subscription =
    typeof session.subscription === "string"
      ? await stripe.subscriptions.retrieve(session.subscription)
      : session.subscription;

  if (!subscription) {
    return;
  }

  await syncStripeSubscription(subscription, userId);
}

export function planLabel(planId: PlanId, interval: BillingInterval): string {
  const plan = getPlan(planId);
  const period = interval === "year" ? "år" : "månad";
  return `${plan?.name ?? planId} · ${period}`;
}
