"use client";

import { useEffect, useState } from "react";
import { viewerLabel } from "@/lib/copy";

type LiveViewerCountProps = {
  slug: string;
  initialLive: boolean;
  initialViewers: number;
};

export function LiveViewerCount({ slug, initialLive, initialViewers }: LiveViewerCountProps) {
  const [live, setLive] = useState(initialLive);
  const [viewers, setViewers] = useState(initialViewers);

  useEffect(() => {
    let active = true;
    async function poll() {
      const response = await fetch(`/api/live-status?slug=${encodeURIComponent(slug)}`, {
        cache: "no-store",
      });
      if (!response.ok || !active) {
        return;
      }
      const data = (await response.json()) as { live?: boolean; viewers?: number };
      setLive(Boolean(data.live));
      setViewers(Number(data.viewers ?? 0));
    }
    const timer = window.setInterval(() => {
      void poll();
    }, 8000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [slug]);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold tracking-wide ${live ? "bg-rose-600 text-white" : "bg-[#142347] text-[#8ea2cc]"}`}>
        {live ? "LIVE" : "OFFLINE"}
      </span>
      {live ? <span className="text-sm text-[#8ea2cc]">{viewerLabel(viewers)}</span> : null}
    </div>
  );
}
