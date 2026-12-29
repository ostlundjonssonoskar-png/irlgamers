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
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-5 py-10 sm:px-8">
      <div>
        <p className="eyebrow">Prenumeration</p>
        <h1 className="display mt-4 text-5xl text-[var(--paper)] sm:text-6xl">
          Din prenumeration
        </h1>
        <p className="mt-3 max-w-2xl text-[var(--muted)]">
          Livesändningar är gratis. Den här sidan finns kvar så att befintliga
          prenumeranter kan se, byta eller avsluta sin plan.
        </p>
      </div>

      {!paymentsEnabled ? (
        <div className="panel px-5 py-4 text-[var(--soft)]">
          Betalningar är inte tillgängliga ännu. Planerna visas nedan, men det
          går inte att starta en prenumeration förrän Stripe är kopplat.
        </div>
      ) : null}

      {params.checkout === "success" && !syncError ? (
        <p className="rounded-2xl border border-[rgba(215,243,106,0.35)] bg-[var(--lime-soft)] px-5 py-4 text-[var(--lime)]">
          Tack! Prenumerationen är synkad. Livesändningar kan tittas på utan prenumeration.
        </p>
      ) : null}
      {params.checkout === "cancel" ? (
        <p className="panel px-5 py-4 text-[var(--soft)]">
          Betalningen avbröts. Ingen plan är startad.
        </p>
      ) : null}
      {params.bytt ? (
        <p className="rounded-2xl border border-[rgba(215,243,106,0.35)] bg-[var(--lime-soft)] px-5 py-4 text-[var(--lime)]">
          Planen är uppdaterad.
        </p>
      ) : null}
      {params.avslut ? (
        <p className="panel px-5 py-4 text-[var(--soft)]">
          Prenumerationen avslutas vid periodens slut. Du har kvar åtkomst till dess.
        </p>
      ) : null}
      {syncError ? (
        <p className="rounded-2xl border border-red-400/30 bg-red-500/10 px-5 py-4 text-red-200">
          {syncError}
        </p>
      ) : null}

      {user && subscription ? (
        <section className="panel p-5 sm:p-6">
          <h2 className="display text-3xl text-[var(--paper)]">Din plan</h2>
          <p className="mt-2 text-[var(--soft)]">
            {planLabel(subscription.plan, subscription.interval)}
          </p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Status: {active ? "aktiv" : subscription.status}
            {subscription.currentPeriodEnd
              ? ` · gäller till ${subscription.currentPeriodEnd.toLocaleDateString("sv-SE")}`
              : ""}
          </p>
          {plan ? (
            <p className="mt-1 text-sm text-[var(--muted)]">
              Kvalitet upp till {plan.maxHeight === 2160 ? "4K" : `${plan.maxHeight}p`}
              {plan.ads ? " · med reklam" : " · reklamfritt"}
            </p>
          ) : null}
          {active && subscription.stripeSubscriptionId && subscription.cancelAtPeriodEnd ? (
            <form action={resumeSubscriptionAction} className="mt-4">
              <p className="mb-3 text-sm text-[var(--lime)]">
                Prenumerationen är uppsagd och avslutas vid periodens slut.
              </p>
              <button type="submit" className="btn-secondary min-h-10 px-4 text-sm">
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
        <div className="panel px-5 py-4 text-[var(--soft)]">
          <Link href="/logga-in?next=/prenumeration" className="text-[var(--lime)] hover:underline">
            Logga in
          </Link>{" "}
          eller{" "}
          <Link href="/skapa-konto" className="text-[var(--lime)] hover:underline">
            skapa konto
          </Link>{" "}
          för att hantera en befintlig prenumeration.
        </div>
      ) : null}

      {user && !subscription ? (
        <p className="panel px-5 py-4 text-[var(--soft)]">
          Du har ingen prenumeration. Livesändningar kan tittas på gratis.
        </p>
      ) : null}

      {subscription ? (
        <PlanPicker
          paymentsEnabled={paymentsEnabled && Boolean(user)}
          currentPlan={subscription.plan}
          currentInterval={subscription.interval}
          hasActiveSubscription={active}
        />
      ) : null}
    </main>
  );
}
