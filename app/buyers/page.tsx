import Link from "next/link";
import { redirect } from "next/navigation";
import { BuyersCheckoutForm } from "@/components/BuyersCheckoutForm";
import { getSessionUser } from "@/lib/auth";
import { getBuyersWallet } from "@/lib/buyers";
import { hasDatabaseUrl } from "@/lib/db";
import { hasStripeSecret } from "@/lib/stripe";

export const dynamic = "force-dynamic";

export default async function BuyersPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/logga-in?next=/buyers");
  }
  const params = await searchParams;
  const wallet = hasDatabaseUrl() ? await getBuyersWallet(user.id) : { balance: 0, received: 0 };

  return (
    <main className="page-wrap max-w-3xl">
      <p className="eyebrow">Buyers</p>
      <h1 className="display mt-2 text-4xl text-white">Köp Buyers</h1>
      <p className="mt-2 text-sm leading-6 text-[#8ea2cc]">
        Buyers är en virtuell valuta för att stötta sändare i chatten. De kan inte lösas in mot pengar.
      </p>
      <section className="panel mt-6 p-5">
        <p className="text-sm text-[#8ea2cc]">Ditt saldo</p>
        <p className="mt-1 text-3xl font-bold text-white">{wallet.balance} Buyers</p>
        <p className="mt-2 text-sm text-[#8ea2cc]">Mottagna Buyers: {wallet.received}</p>
      </section>
      {params.checkout === "success" ? (
        <p className="mt-4 text-sm text-[#8ea2cc]">
          Betalningen behandlas. Saldot uppdateras när Stripe har bekräftat köpet.
        </p>
      ) : null}
      {params.checkout === "cancel" ? (
        <p className="mt-4 text-sm text-[#8ea2cc]">Köpet avbröts. Inga Buyers har dragits.</p>
      ) : null}
      <div className="mt-6">
        {hasStripeSecret() ? (
          <BuyersCheckoutForm />
        ) : (
          <p className="text-sm text-[#8ea2cc]">Betalningar är inte tillgängliga ännu.</p>
        )}
      </div>
      <p className="mt-6 text-sm text-[#8ea2cc]">
        <Link href="/min-kanal" className="text-white underline">Tillbaka till din kanal</Link>
      </p>
    </main>
  );
}
