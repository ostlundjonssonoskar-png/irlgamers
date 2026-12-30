"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getChannelBySlug } from "@/lib/channels";
import {
  getChannelSubscription,
  isActiveChannelSubscription,
} from "@/lib/channel-subscriptions";
import {
  CHANNEL_SUB_KIND,
  CREATOR_PROGRAM,
  paidChannelSubscriptionsEnabled,
} from "@/lib/creator-program";
import { hasDatabaseUrl } from "@/lib/db";
import { getChannelMonetization } from "@/lib/monetization";
import { appOrigin, getStripe, hasStripeSecret } from "@/lib/stripe";

export type ChannelSubFormState = {
  error?: string;
};

export async function startChannelSubscribeAction(
  _prev: ChannelSubFormState,
  formData: FormData,
): Promise<ChannelSubFormState> {
  if (!hasDatabaseUrl()) {
    return { error: "Databasen är inte konfigurerad ännu." };
  }
  if (!paidChannelSubscriptionsEnabled()) {
    return { error: "Kanalprenumerationer är inte öppna än." };
  }
  if (!hasStripeSecret()) {
    return { error: "Betalningar är inte tillgängliga ännu." };
  }

  const slug = String(formData.get("slug") ?? "").trim();
  const user = await getSessionUser();
  if (!user) {
    redirect(`/logga-in?next=/kanal/${encodeURIComponent(slug)}`);
  }

  const channel = await getChannelBySlug(slug);
  if (!channel || channel.banned) {
    return { error: "Kanalen är inte tillgänglig." };
  }
  if (channel.userId === user.id) {
    return { error: "Du kan inte prenumerera på din egen kanal." };
  }

  const monetization = await getChannelMonetization(channel.id);
  if (monetization?.status !== "approved") {
    return { error: "Den här kanalen tar inte emot prenumerationer." };
  }

  const existing = await getChannelSubscription(user.id, channel.id);
  if (isActiveChannelSubscription(existing)) {
    return { error: "Du prenumererar redan på den här kanalen." };
  }

  const origin = appOrigin(await headers());
  const stripe = getStripe();
  let checkoutUrl: string | null = null;
  try {
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      locale: "sv",
      client_reference_id: user.id,
      customer_email: user.email,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: CREATOR_PROGRAM.currency,
            unit_amount: CREATOR_PROGRAM.channelSubPriceOre,
            recurring: { interval: "month" },
            product_data: {
              name: `Prenumeration på ${channel.displayName}`,
              description:
                "Månadsprenumeration på kanalen. Utbetalningar till kreatörer är inte aktiverade än.",
            },
          },
        },
      ],
      success_url: `${origin}/kanal/${channel.slug}?prenumeration=klar`,
      cancel_url: `${origin}/kanal/${channel.slug}?prenumeration=avbruten`,
      metadata: {
        kind: CHANNEL_SUB_KIND,
        userId: user.id,
        channelId: channel.id,
        creatorUserId: channel.userId,
      },
      subscription_data: {
        metadata: {
          kind: CHANNEL_SUB_KIND,
          userId: user.id,
          channelId: channel.id,
          creatorUserId: channel.userId,
        },
      },
    });
    checkoutUrl = session.url;
  } catch {
    return { error: "Kunde inte starta betalningen." };
  }

  if (!checkoutUrl) {
    return { error: "Kunde inte starta betalningen." };
  }
  redirect(checkoutUrl);
}
