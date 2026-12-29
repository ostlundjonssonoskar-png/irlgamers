import Link from "next/link";
import {
  cancelSubscriptionAction,
  resumeSubscriptionAction,
} from "@/app/actions/billing";
import { PlanPicker } from "@/components/PlanPicker";
import { getSessionUser } from "@/lib/auth";
import { hasDatabaseUrl } from "@/lib/db";
import { getPlan } from "@/lib/plans";
import { hasStripeSecret } from "@/lib/stripe";
import {
  getSubscriptionForUser,
  isActiveSubscription,
  planLabel,
  syncCheckoutSession,
} from "@/lib/subscriptions";

export const dynamic = "force-dynamic";

type SubscriptionPageProps = {
  searchParams: Promise<{
    checkout?: string;
    session_id?: string;
    bytt?: string;
    avslut?: string;
  }>;
};

export default async function SubscriptionPage({
  searchParams,
}: SubscriptionPageProps) {
  const params = await searchParams;
  const user = await getSessionUser();
  const paymentsEnabled = hasStripeSecret();

  let syncError: string | null = null;
  if (
    user &&
    hasDatabaseUrl() &&
    paymentsEnabled &&
    params.checkout === "success" &&
    params.session_id
  ) {
    try {
      await syncCheckoutSession(params.session_id, user.id);
    } catch (error) {
      syncError =
        error instanceof Error
          ? error.message
          : "Kunde inte bekräfta betalningen ännu.";
    }
  }

  const subscription =
    user && hasDatabaseUrl() ? await getSubscriptionForUser(user.id) : null;
  const active = isActiveSubscription(subscription);
  const plan = subscription ? getPlan(subscription.plan) : null;

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6">
      <div>
        <p className="text-sm uppercase tracking-[0.2em] text-amber-300">
          Prenumeration
        </p>
        <h1 className="mt-1 text-3xl font-semibold text-white sm:text-4xl">
          Välj hur du vill titta
        </h1>
        <p className="mt-2 max-w-2xl text-zinc-400">
          Tre planer i svenska kronor. Byt eller avsluta när du vill, direkt här
          på sajten.
        </p>
      </div>

      {!paymentsEnabled ? (
        <div className="rounded-2xl border border-white/10 bg-[#12141c] px-5 py-4 text-zinc-300">
          Betalningar är inte tillgängliga ännu. Planerna visas nedan, men det
          går inte att starta en prenumeration förrän Stripe är kopplat.
        </div>
      ) : null}

      {params.checkout === "success" && !syncError ? (
        <p className="rounded-2xl border border-amber-300/30 bg-amber-400/10 px-5 py-4 text-amber-100">
          Tack! Prenumerationen är synkad och du kan börja titta direkt.
        </p>
      ) : null}
      {params.checkout === "cancel" ? (
        <p className="rounded-2xl border border-white/10 bg-[#12141c] px-5 py-4 text-zinc-300">
          Betalningen avbröts. Ingen plan är startad.
        </p>
      ) : null}
      {params.bytt ? (
        <p className="rounded-2xl border border-amber-300/30 bg-amber-400/10 px-5 py-4 text-amber-100">
          Planen är uppdaterad.
        </p>
      ) : null}
      {params.avslut ? (
        <p className="rounded-2xl border border-white/10 bg-[#12141c] px-5 py-4 text-zinc-300">
          Prenumerationen avslutas vid periodens slut. Du har kvar åtkomst till dess.
        </p>
      ) : null}
      {syncError ? (
        <p className="rounded-2xl border border-red-400/30 bg-red-500/10 px-5 py-4 text-red-200">
          {syncError}
        </p>
      ) : null}

      {user && subscription ? (
        <section className="rounded-3xl border border-white/10 bg-[#12141c] p-5 sm:p-6">
          <h2 className="text-xl font-semibold text-white">Din plan</h2>
          <p className="mt-2 text-zinc-300">
            {planLabel(subscription.plan, subscription.interval)}
          </p>
          <p className="mt-1 text-sm text-zinc-400">
            Status: {active ? "aktiv" : subscription.status}
            {subscription.currentPeriodEnd
              ? ` · gäller till ${subscription.currentPeriodEnd.toLocaleDateString("sv-SE")}`
              : ""}
          </p>
          {plan ? (
            <p className="mt-1 text-sm text-zinc-400">
              Kvalitet upp till {plan.maxHeight === 2160 ? "4K" : `${plan.maxHeight}p`}
              {plan.ads ? " · med reklam" : " · reklamfritt"}
            </p>
          ) : null}
          {active && subscription.stripeSubscriptionId && subscription.cancelAtPeriodEnd ? (
            <form action={resumeSubscriptionAction} className="mt-4">
              <p className="mb-3 text-sm text-amber-200">
                Prenumerationen är uppsagd och avslutas vid periodens slut.
              </p>
              <button
                type="submit"
                className="rounded-xl border border-white/15 px-4 py-2 text-sm text-white hover:bg-white/5"
              >
                Ångra uppsägning
              </button>
            </form>
          ) : null}
          {active && subscription.stripeSubscriptionId && !subscription.cancelAtPeriodEnd ? (
            <form action={cancelSubscriptionAction} className="mt-4">
              <button
                type="submit"
                className="rounded-xl border border-red-400/30 px-4 py-2 text-sm text-red-200 hover:bg-red-500/10"
              >
                Avsluta vid periodens slut
              </button>
            </form>
          ) : null}
        </section>
      ) : null}

      {!user ? (
        <div className="rounded-2xl border border-white/10 bg-[#12141c] px-5 py-4 text-zinc-300">
          <Link href="/logga-in?next=/prenumeration" className="text-amber-300 hover:underline">
            Logga in
          </Link>{" "}
          eller{" "}
          <Link href="/skapa-konto" className="text-amber-300 hover:underline">
            skapa konto
          </Link>{" "}
          för att välja en plan.
        </div>
      ) : null}

      <PlanPicker
        paymentsEnabled={paymentsEnabled && Boolean(user)}
        currentPlan={subscription?.plan}
        currentInterval={subscription?.interval}
        hasActiveSubscription={active}
      />
    </main>
  );
}
