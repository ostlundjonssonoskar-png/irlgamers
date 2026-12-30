"use client";

import { useActionState } from "react";
import { startBuyersCheckoutAction, type BuyersFormState } from "@/app/actions/buyers";
import { BUYERS_PACKAGES, formatBuyersPrice } from "@/lib/buyers-packages";

export function BuyersCheckoutForm() {
  const [state, action, pending] = useActionState(startBuyersCheckoutAction, {} as BuyersFormState);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {BUYERS_PACKAGES.map((pack) => (
          <form key={pack.id} action={action} className="panel flex items-center justify-between gap-3 p-4">
            <div>
              <p className="text-lg font-bold text-white">{pack.buyers} Buyers</p>
              <p className="text-sm text-[#8ea2cc]">{formatBuyersPrice(pack.priceOre)}</p>
            </div>
            <input type="hidden" name="packageId" value={pack.id} />
            <button type="submit" disabled={pending} className="btn-primary min-h-10 px-4">
              Köp
            </button>
          </form>
        ))}
      </div>
      {state.error ? <p className="text-sm text-red-300">{state.error}</p> : null}
    </div>
  );
}
