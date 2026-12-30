import { NextResponse } from "next/server";
import type Stripe from "stripe";
import {
  creditBuyersCheckout,
  handleBuyersDisputeClosed,
  handleBuyersDisputeCreated,
  handleBuyersRefund,
} from "@/lib/buyers";
import {
  creditChannelSubscriptionInvoice,
  getChannelSubscriptionByStripeId,
  isChannelCheckoutSession,
  isChannelStripeSubscription,
  syncChannelStripeSubscription,
} from "@/lib/channel-subscriptions";
import { getStripe, hasStripeSecret, hasStripeWebhookSecret } from "@/lib/stripe";
import {
  getSubscriptionByCustomerId,
  getSubscriptionByStripeId,
  syncStripeSubscription,
  upsertSubscription,
} from "@/lib/subscriptions";

export const runtime = "nodejs";

async function subscriptionFromInvoice(
  invoice: Stripe.Invoice,
): Promise<Stripe.Subscription | null> {
  const stripe = getStripe();
  const legacy = invoice as Stripe.Invoice & {
    subscription?: string | Stripe.Subscription | null;
  };
  const parentSub = invoice.parent?.subscription_details?.subscription;
  const raw = parentSub ?? legacy.subscription ?? null;
  if (!raw) {
    return null;
  }
  if (typeof raw !== "string") {
    return raw;
  }
  return stripe.subscriptions.retrieve(raw);
}

export async function POST(request: Request): Promise<NextResponse> {
  if (!hasStripeSecret() || !hasStripeWebhookSecret()) {
    return NextResponse.json(
      { error: "Stripe är inte konfigurerat." },
      { status: 503 },
    );
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Saknar signatur." }, { status: 400 });
  }

  const payload = await request.text();
  const stripe = getStripe();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      payload,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!,
    );
  } catch {
    return NextResponse.json({ error: "Ogiltig signatur." }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.mode === "payment" && session.metadata?.kind === "buyers") {
          await creditBuyersCheckout(event.id, event.type, session);
          break;
        }
        if (event.type !== "checkout.session.completed") {
          break;
        }
        if (isChannelCheckoutSession(session)) {
          const userId =
            session.client_reference_id ?? session.metadata?.userId ?? null;
          const subscriptionId =
            typeof session.subscription === "string"
              ? session.subscription
              : session.subscription?.id;
          if (subscriptionId) {
            const subscription = await stripe.subscriptions.retrieve(subscriptionId);
            await syncChannelStripeSubscription(subscription, userId);
          }
          break;
        }
        const userId =
          session.client_reference_id ?? session.metadata?.userId ?? null;
        const subscriptionId =
          typeof session.subscription === "string"
            ? session.subscription
            : session.subscription?.id;
        if (subscriptionId) {
          const subscription = await stripe.subscriptions.retrieve(subscriptionId);
          await syncStripeSubscription(subscription, userId);
        }
        break;
      }
      case "charge.refunded": {
        await handleBuyersRefund(event.id, event.data.object as Stripe.Charge);
        break;
      }
      case "charge.dispute.created": {
        await handleBuyersDisputeCreated(event.id, event.data.object as Stripe.Dispute);
        break;
      }
      case "charge.dispute.closed": {
        await handleBuyersDisputeClosed(event.id, event.data.object as Stripe.Dispute);
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const existingChannelSub = await getChannelSubscriptionByStripeId(
          subscription.id,
        );
        if (isChannelStripeSubscription(subscription) || existingChannelSub) {
          await syncChannelStripeSubscription(subscription);
          break;
        }
        await syncStripeSubscription(subscription);
        break;
      }
      case "invoice.paid":
      case "invoice.payment_succeeded": {
        const invoice = event.data.object as Stripe.Invoice;
        const subscription = await subscriptionFromInvoice(invoice);
        if (subscription) {
          const channelSub =
            (await syncChannelStripeSubscription(subscription)) ??
            (await getChannelSubscriptionByStripeId(subscription.id));
          if (channelSub && invoice.id) {
            await creditChannelSubscriptionInvoice({
              eventId: event.id,
              eventType: event.type,
              invoiceId: invoice.id,
              subscriptionId: subscription.id,
              amountPaidOre: invoice.amount_paid ?? 0,
            });
          }
        }
        break;
      }
      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        const subscription = await subscriptionFromInvoice(invoice);
        if (subscription && isChannelStripeSubscription(subscription)) {
          await syncChannelStripeSubscription(subscription);
          break;
        }
        if (subscription) {
          await syncStripeSubscription(subscription);
        } else {
          const customerId =
            typeof invoice.customer === "string"
              ? invoice.customer
              : invoice.customer?.id;
          if (customerId) {
            const existing =
              (await getSubscriptionByCustomerId(customerId)) ??
              (invoice.id
                ? await getSubscriptionByStripeId(String(invoice.id))
                : null);
            if (existing) {
              await upsertSubscription({
                userId: existing.userId,
                plan: existing.plan,
                interval: existing.interval,
                status: "past_due",
                currentPeriodEnd: existing.currentPeriodEnd,
                cancelAtPeriodEnd: existing.cancelAtPeriodEnd,
                stripeCustomerId: existing.stripeCustomerId,
                stripeSubscriptionId: existing.stripeSubscriptionId,
              });
            }
          }
        }
        break;
      }
      default:
        break;
    }
  } catch (error) {
    console.error("Stripe webhook failed", error);
    return NextResponse.json({ error: "Webhook misslyckades." }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
