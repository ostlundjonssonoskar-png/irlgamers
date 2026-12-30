"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getBuyersPackage } from "@/lib/buyers-packages";
import { hasDatabaseUrl, query } from "@/lib/db";
import { appOrigin, getStripe, hasStripeSecret } from "@/lib/stripe";

export type BuyersFormState = {
  error?: string;
};

export async function startBuyersCheckoutAction(
  _prev: BuyersFormState,
  formData: FormData,
): Promise<BuyersFormState> {
  if (!hasDatabaseUrl()) {
    return { error: "Databasen är inte konfigurerad ännu." };
  }
  const user = await getSessionUser();
  if (!user) {
    redirect("/logga-in?next=/buyers");
  }
  if (!hasStripeSecret()) {
    return { error: "Betalningar är inte tillgängliga ännu." };
  }

  const pack = getBuyersPackage(String(formData.get("packageId") ?? ""));
  if (!pack) {
    return { error: "Välj ett giltigt paket." };
  }

  const origin = appOrigin(await headers());
  const stripe = getStripe();
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    locale: "sv",
    client_reference_id: user.id,
    customer_email: user.email,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "sek",
          unit_amount: pack.priceOre,
          product_data: {
            name: `${pack.buyers} Buyers`,
            description: "Virtuell valuta för att stötta sändare i chatten.",
          },
        },
      },
    ],
    success_url: `${origin}/buyers?checkout=success`,
    cancel_url: `${origin}/buyers?checkout=cancel`,
    metadata: {
      kind: "buyers",
      userId: user.id,
      packageId: pack.id,
    },
  });

  if (session.id) {
    await query(
      `INSERT INTO buyers_purchases (
         user_id, package_id, buyers_amount, amount_ore, stripe_session_id, status
       ) VALUES ($1,$2,$3,$4,$5,'pending')
       ON CONFLICT (stripe_session_id) DO NOTHING`,
      [user.id, pack.id, pack.buyers, pack.priceOre, session.id],
    );
  }

  if (!session.url) {
    return { error: "Kunde inte starta betalningen." };
  }
  redirect(session.url);
}
