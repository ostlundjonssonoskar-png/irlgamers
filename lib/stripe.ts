import Stripe from "stripe";
import {
  lookupKey,
  PLANS,
  type BillingInterval,
  type PlanId,
  priceOre,
} from "@/lib/plans";

let stripeClient: Stripe | null = null;
let pricesReady: Promise<void> | null = null;

export function hasStripeSecret(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export function hasStripeWebhookSecret(): boolean {
  return Boolean(process.env.STRIPE_WEBHOOK_SECRET);
}

export function getStripe(): Stripe {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) {
    throw new Error("STRIPE_SECRET_KEY saknas");
  }
  if (!stripeClient) {
    stripeClient = new Stripe(secret);
  }
  return stripeClient;
}

async function ensurePrices(): Promise<void> {
  const stripe = getStripe();
  const keys = PLANS.flatMap((plan) => [
    lookupKey(plan.id, "month"),
    lookupKey(plan.id, "year"),
  ]);
  const existing = await stripe.prices.list({
    lookup_keys: keys,
    active: true,
    limit: 20,
  });
  const found = new Set(
    existing.data
      .map((price) => price.lookup_key)
      .filter((key): key is string => Boolean(key)),
  );

  for (const plan of PLANS) {
    for (const interval of ["month", "year"] as BillingInterval[]) {
      const key = lookupKey(plan.id, interval);
      if (found.has(key)) {
        continue;
      }

      const product = await stripe.products.create({
        name: `IRLGamers ${plan.name}`,
        description: plan.description,
        metadata: { planId: plan.id },
      });

      try {
        await stripe.prices.create({
          product: product.id,
          currency: "sek",
          unit_amount: priceOre(plan, interval),
          recurring: { interval },
          lookup_key: key,
          transfer_lookup_key: true,
          metadata: { planId: plan.id, interval },
        });
      } catch (error) {
        const listed = await stripe.prices.list({
          lookup_keys: [key],
          active: true,
          limit: 1,
        });
        if (listed.data.length === 0) {
          throw error;
        }
      }
    }
  }
}

export async function getPriceId(
  planId: PlanId,
  interval: BillingInterval,
): Promise<string> {
  if (!pricesReady) {
    pricesReady = ensurePrices().catch((error) => {
      pricesReady = null;
      throw error;
    });
  }
  await pricesReady;

  const stripe = getStripe();
  const key = lookupKey(planId, interval);
  const listed = await stripe.prices.list({
    lookup_keys: [key],
    active: true,
    limit: 1,
  });
  const price = listed.data[0];
  if (!price) {
    throw new Error("Kunde inte hitta Stripe-priset.");
  }
  return price.id;
}

export function appOrigin(requestHeaders: Headers): string {
  const host =
    requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const proto = requestHeaders.get("x-forwarded-proto") ?? "http";
  if (host) {
    return `${proto}://${host}`;
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return "http://localhost:3000";
}
