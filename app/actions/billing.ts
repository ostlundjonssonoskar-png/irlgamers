"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { hasDatabaseUrl } from "@/lib/db";
import {
  isBillingInterval,
  isPlanId,
  type BillingInterval,
  type PlanId,
} from "@/lib/plans";
import { appOrigin, getPriceId, getStripe, hasStripeSecret } from "@/lib/stripe";
import {
  getSubscriptionForUser,
  isActiveSubscription,
  syncStripeSubscription,
} from "@/lib/subscriptions";

export type BillingFormState = {
  error?: string;
};

async function requireBillingUser() {
  if (!hasDatabaseUrl()) {
    throw new Error("Databasen är inte konfigurerad ännu.");
  }
  const user = await getSessionUser();
  if (!user) {
    redirect("/logga-in?next=/prenumeration");
  }
  return user;
}

function parsePlanSelection(formData: FormData): {
  planId: PlanId;
  interval: BillingInterval;
} | { error: string } {
  const planId = String(formData.get("planId") ?? "");
  const interval = String(formData.get("interval") ?? "");
  if (!isPlanId(planId) || !isBillingInterval(interval)) {
    return { error: "Välj en giltig plan." };
  }
  return { planId, interval };
}

export async function startCheckoutAction(
  _prev: BillingFormState,
  formData: FormData,
): Promise<BillingFormState> {
  const user = await requireBillingUser();
  if (!hasStripeSecret()) {
    return { error: "Betalningar är inte tillgängliga ännu." };
  }

  const selection = parsePlanSelection(formData);
  if ("error" in selection) {
    return selection;
  }

  const existing = await getSubscriptionForUser(user.id);
  if (isActiveSubscription(existing) && existing?.stripeSubscriptionId) {
    return changePlanAction(_prev, formData);
  }

  const origin = appOrigin(await headers());
  const stripe = getStripe();
  const priceId = await getPriceId(selection.planId, selection.interval);

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    locale: "sv",
    client_reference_id: user.id,
    customer: existing?.stripeCustomerId ?? undefined,
    customer_email: existing?.stripeCustomerId ? undefined : user.email,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${origin}/prenumeration?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/prenumeration?checkout=cancel`,
    metadata: {
      userId: user.id,
      planId: selection.planId,
      interval: selection.interval,
    },
    subscription_data: {
      metadata: {
        userId: user.id,
        planId: selection.planId,
        interval: selection.interval,
      },
    },
  });

  if (!session.url) {
    return { error: "Kunde inte starta betalningen." };
  }

  redirect(session.url);
}

export async function changePlanAction(
  _prev: BillingFormState,
  formData: FormData,
): Promise<BillingFormState> {
  const user = await requireBillingUser();
  if (!hasStripeSecret()) {
    return { error: "Betalningar är inte tillgängliga ännu." };
  }

  const selection = parsePlanSelection(formData);
  if ("error" in selection) {
    return selection;
  }

  const existing = await getSubscriptionForUser(user.id);
  if (!existing?.stripeSubscriptionId || !isActiveSubscription(existing)) {
    return startCheckoutAction(_prev, formData);
  }

  if (
    existing.plan === selection.planId &&
    existing.interval === selection.interval
  ) {
    return { error: "Du har redan den här planen." };
  }

  const stripe = getStripe();
  const priceId = await getPriceId(selection.planId, selection.interval);
  const current = await stripe.subscriptions.retrieve(existing.stripeSubscriptionId);
  const itemId = current.items.data[0]?.id;
  if (!itemId) {
    return { error: "Prenumerationen kunde inte uppdateras." };
  }

  const updated = await stripe.subscriptions.update(existing.stripeSubscriptionId, {
    items: [{ id: itemId, price: priceId }],
    proration_behavior: "create_prorations",
    cancel_at_period_end: false,
    metadata: {
      userId: user.id,
      planId: selection.planId,
      interval: selection.interval,
    },
  });

  await syncStripeSubscription(updated, user.id);
  revalidatePath("/prenumeration");
  revalidatePath("/");
  redirect("/prenumeration?bytt=1");
}

export async function cancelSubscriptionAction(): Promise<void> {
  const user = await requireBillingUser();
  if (!hasStripeSecret()) {
    redirect("/prenumeration");
  }

  const existing = await getSubscriptionForUser(user.id);
  if (!existing?.stripeSubscriptionId) {
    redirect("/prenumeration");
  }

  const stripe = getStripe();
  const updated = await stripe.subscriptions.update(existing.stripeSubscriptionId, {
    cancel_at_period_end: true,
  });
  await syncStripeSubscription(updated, user.id);
  revalidatePath("/prenumeration");
  redirect("/prenumeration?avslut=1");
}

export async function resumeSubscriptionAction(): Promise<void> {
  const user = await requireBillingUser();
  if (!hasStripeSecret()) {
    redirect("/prenumeration");
  }

  const existing = await getSubscriptionForUser(user.id);
  if (!existing?.stripeSubscriptionId) {
    redirect("/prenumeration");
  }

  const stripe = getStripe();
  const updated = await stripe.subscriptions.update(existing.stripeSubscriptionId, {
    cancel_at_period_end: false,
  });
  await syncStripeSubscription(updated, user.id);
  revalidatePath("/prenumeration");
  redirect("/prenumeration");
}
