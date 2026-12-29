"use client";

import { useActionState, useState } from "react";
import {
  changePlanAction,
  startCheckoutAction,
  type BillingFormState,
} from "@/app/actions/billing";
import {
  formatSek,
  PLANS,
  yearlySavingsOre,
  type BillingInterval,
  type PlanId,
} from "@/lib/plans";

type PlanPickerProps = {
  paymentsEnabled: boolean;
  currentPlan?: PlanId | null;
  currentInterval?: BillingInterval | null;
  hasActiveSubscription: boolean;
};

export function PlanPicker({
  paymentsEnabled,
  currentPlan,
  currentInterval,
  hasActiveSubscription,
}: PlanPickerProps) {
  const [interval, setInterval] = useState<BillingInterval>(
    currentInterval ?? "month",
  );
  const action = hasActiveSubscription ? changePlanAction : startCheckoutAction;
  const [state, formAction, pending] = useActionState<BillingFormState, FormData>(
    action,
    {},
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-center">
        <div className="inline-flex rounded-full border border-white/10 bg-[#12141c] p-1">
          <button
            type="button"
            onClick={() => setInterval("month")}
            className={`rounded-full px-4 py-2 text-sm ${
              interval === "month" ? "bg-amber-400 font-semibold text-black" : "text-zinc-300"
            }`}
          >
            Månadsvis
          </button>
          <button
            type="button"
            onClick={() => setInterval("year")}
            className={`rounded-full px-4 py-2 text-sm ${
              interval === "year" ? "bg-amber-400 font-semibold text-black" : "text-zinc-300"
            }`}
          >
            Årsvis
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {PLANS.map((plan) => {
          const price = interval === "year" ? plan.yearlyOre : plan.monthlyOre;
          const savings = yearlySavingsOre(plan);
          const isCurrent =
            currentPlan === plan.id && currentInterval === interval;
          return (
            <article
              key={plan.id}
              className="flex flex-col rounded-3xl border border-white/10 bg-[#12141c] p-5"
            >
              <h2 className="text-xl font-semibold text-white">{plan.name}</h2>
              <p className="mt-2 text-sm text-zinc-400">{plan.description}</p>
              <p className="mt-4 text-3xl font-semibold text-white">
                {formatSek(price)}
                <span className="text-base font-normal text-zinc-400">
                  /{interval === "year" ? "år" : "mån"}
                </span>
              </p>
              {interval === "year" ? (
                <p className="mt-1 text-sm text-amber-200">
                  Spara {formatSek(savings)} jämfört med månadsbetalning
                </p>
              ) : (
                <p className="mt-1 text-sm text-zinc-500">
                  eller {formatSek(plan.yearlyOre)}/år
                </p>
              )}
              <ul className="mt-4 space-y-1 text-sm text-zinc-300">
                {plan.features.map((feature) => (
                  <li key={feature}>• {feature}</li>
                ))}
              </ul>
              <form action={formAction} className="mt-5">
                <input type="hidden" name="planId" value={plan.id} />
                <input type="hidden" name="interval" value={interval} />
                <button
                  type="submit"
                  disabled={!paymentsEnabled || pending || isCurrent}
                  className="w-full rounded-xl bg-amber-400 px-4 py-2.5 font-semibold text-black transition hover:bg-amber-300 disabled:opacity-50"
                >
                  {isCurrent
                    ? "Nuvarande plan"
                    : hasActiveSubscription
                      ? "Byt till den här planen"
                      : "Välj plan"}
                </button>
              </form>
            </article>
          );
        })}
      </div>
      {state.error ? (
        <p className="rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
          {state.error}
        </p>
      ) : null}
    </div>
  );
}
