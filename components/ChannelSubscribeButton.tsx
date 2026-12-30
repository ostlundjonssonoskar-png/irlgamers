"use client";

import { useActionState } from "react";
import {
  startChannelSubscribeAction,
  type ChannelSubFormState,
} from "@/app/actions/channel-sub";

const initialState: ChannelSubFormState = {};

export function ChannelSubscribeButton({
  slug,
  priceLabel,
  signedIn,
  alreadySubscribed,
}: {
  slug: string;
  priceLabel: string;
  signedIn: boolean;
  alreadySubscribed: boolean;
}) {
  const [state, action, pending] = useActionState(
    startChannelSubscribeAction,
    initialState,
  );

  if (!signedIn) {
    return (
      <a
        href={`/logga-in?next=/kanal/${encodeURIComponent(slug)}`}
        className="btn-primary inline-flex min-h-11 items-center px-4"
      >
        Prenumerera · {priceLabel}
      </a>
    );
  }

  if (alreadySubscribed) {
    return (
      <span className="btn-secondary inline-flex min-h-11 items-center px-4">
        Prenumererar
      </span>
    );
  }

  return (
    <form action={action} className="flex flex-col items-end gap-2">
      <input type="hidden" name="slug" value={slug} />
      <button type="submit" className="btn-primary min-h-11 px-4" disabled={pending}>
        {pending ? "Öppnar…" : `Prenumerera · ${priceLabel}`}
      </button>
      {state.error ? <p className="text-sm text-rose-300">{state.error}</p> : null}
    </form>
  );
}
