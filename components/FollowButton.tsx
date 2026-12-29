"use client";

import { useState } from "react";

type FollowButtonProps = {
  channelId: string;
  initialFollowing: boolean;
  signedIn: boolean;
};

export function FollowButton({ channelId, initialFollowing, signedIn }: FollowButtonProps) {
  const [following, setFollowing] = useState(initialFollowing);
  const [pending, setPending] = useState(false);

  if (!signedIn) {
    return (
      <a href="/logga-in" className="btn-secondary inline-flex min-h-11 items-center px-4">
        Logga in för att följa
      </a>
    );
  }

  async function toggle() {
    setPending(true);
    const response = await fetch("/api/follow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channelId }),
    });
    setPending(false);
    if (response.ok) {
      const data = (await response.json()) as { following?: boolean };
      setFollowing(Boolean(data.following));
    }
  }

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => void toggle()}
      className={following ? "btn-secondary min-h-11 px-4" : "btn-primary min-h-11 px-4"}
    >
      {following ? "Följer" : "Följ"}
    </button>
  );
}
