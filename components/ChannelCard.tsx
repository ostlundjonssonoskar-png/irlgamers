import Link from "next/link";
import type { LiveChannel } from "@/lib/channels";

export function ChannelCard({ channel }: { channel: LiveChannel }) {
  return (
    <Link
      href={`/kanal/${channel.slug}`}
      className="block border border-[var(--line)] bg-[var(--panel)] p-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--lime)]"
    >
      <div className="flex aspect-video items-center justify-center bg-black text-sm text-[var(--muted)]">
        {channel.live ? "LIVE" : "OFFLINE"}
      </div>
      <p className="mt-3 text-sm text-[var(--lime)]">
        {channel.live ? `${channel.viewers} tittare` : "Offline"}
      </p>
      <h2 className="mt-1 text-lg text-[var(--paper)]">{channel.displayName}</h2>
      <p className="text-sm text-[var(--muted)]">{channel.title || "Ingen titel"}</p>
      <p className="mt-1 text-xs uppercase tracking-[0.14em] text-[var(--soft)]">
        {channel.categoryName ?? "Ingen kategori"}
      </p>
    </Link>
  );
}
