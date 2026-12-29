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
        <div className="inline-flex rounded-full border border-[var(--line)] bg-[var(--panel)] p-1">
          <button
            type="button"
            onClick={() => setInterval("month")}
            className={`rounded-full px-4 py-2 text-sm ${
              interval === "month" ? "bg-[var(--lime)] font-semibold text-black" : "text-[var(--soft)]"
            }`}
          >
            Månadsvis
          </button>
          <button
            type="button"
            onClick={() => setInterval("year")}
            className={`rounded-full px-4 py-2 text-sm ${
              interval === "year" ? "bg-[var(--lime)] font-semibold text-black" : "text-[var(--soft)]"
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
              className="panel flex flex-col p-5"
            >
              <h2 className="display text-3xl text-[var(--paper)]">{plan.name}</h2>
              <p className="mt-2 text-sm text-[var(--muted)]">{plan.description}</p>
              <p className="mt-4 text-3xl font-semibold text-[var(--paper)]">
                {formatSek(price)}
                <span className="text-base font-normal text-[var(--muted)]">
                  /{interval === "year" ? "år" : "mån"}
                </span>
              </p>
              {interval === "year" ? (
                <p className="mt-1 text-sm text-[var(--lime)]">
                  Spara {formatSek(savings)} jämfört med månadsbetalning
                </p>
              ) : (
                <p className="mt-1 text-sm text-[var(--muted)]">
                  eller {formatSek(plan.yearlyOre)}/år
                </p>
              )}
              <ul className="mt-4 space-y-1 text-sm text-[var(--soft)]">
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
                  className="btn-primary w-full"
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
