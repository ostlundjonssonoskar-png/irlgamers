"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChannelAvatar } from "@/components/ChannelAvatar";

type SidebarChannel = {
  slug: string;
  displayName: string;
  live: boolean;
  viewers: number;
  categoryName: string | null;
  avatarUrl: string | null;
};

type SidebarChannelsProps = {
  following: SidebarChannel[];
  live: SidebarChannel[];
  signedIn: boolean;
};

export function SidebarChannels({ following, live, signedIn }: SidebarChannelsProps) {
  const [liveNow, setLiveNow] = useState(live);
  const [followed, setFollowed] = useState(following);

  useEffect(() => {
    let active = true;
    async function poll() {
      const response = await fetch("/api/live-status", { cache: "no-store" });
      if (!response.ok || !active) {
        return;
      }
      const data = (await response.json()) as {
        channels?: Array<{
          slug: string;
          displayName: string;
          categoryName: string | null;
          viewers: number;
          avatarUrl: string | null;
        }>;
      };
      const channels = (data.channels ?? []).map((channel) => ({
        ...channel,
        live: true,
      }));
      setLiveNow(channels);
      const liveMap = new Map(channels.map((channel) => [channel.slug, channel]));
      setFollowed((current) =>
        current.map((channel) => {
          const match = liveMap.get(channel.slug);
          return match
            ? { ...channel, live: true, viewers: match.viewers }
            : { ...channel, live: false, viewers: 0 };
        }),
      );
    }
    const timer = window.setInterval(() => {
      void poll();
    }, 8000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  return (
    <>
      {signedIn ? (
        <section>
          <h2 className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-[#8ea2cc]">Följer</h2>
          {followed.length === 0 ? (
            <p className="px-3 text-xs text-[#60739e]">Du följer inga kanaler än.</p>
          ) : (
            <ul className="space-y-1">
              {followed.map((channel) => (
                <li key={channel.slug}>
                  <Link href={`/kanal/${channel.slug}`} className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm hover:bg-blue-500/10">
                    <ChannelAvatar name={channel.displayName} src={channel.avatarUrl} size="sm" />
                    <span className={`min-w-0 flex-1 truncate ${channel.live ? "text-white" : "text-slate-400"}`}>
                      {channel.displayName}
                    </span>
                    <span className="text-[10px] text-[#60739e]">
                      {channel.live ? `${channel.viewers}` : "Offline"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
      <section>
        <h2 className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-[#8ea2cc]">Live nu</h2>
        {liveNow.length === 0 ? (
          <p className="px-3 text-xs leading-5 text-[#60739e]">Ingen sänder just nu.</p>
        ) : (
          <ul className="space-y-1">
            {liveNow.map((channel) => (
              <li key={channel.slug}>
                <Link href={`/kanal/${channel.slug}`} className="flex items-center gap-2 rounded-lg px-3 py-1.5 hover:bg-blue-500/10">
                  <ChannelAvatar name={channel.displayName} src={channel.avatarUrl} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-white">{channel.displayName}</span>
                    <span className="block truncate text-[11px] text-[#60739e]">{channel.categoryName ?? "IRL"}</span>
                  </span>
                  <span className="text-[10px] text-[#8ea2cc]">{channel.viewers}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
