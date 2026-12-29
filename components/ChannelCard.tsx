import Link from "next/link";
import type { LiveChannel } from "@/lib/channels";

export function ChannelCard({ channel }: { channel: LiveChannel }) {
  return (
    <Link href={`/kanal/${channel.slug}`} className="card block hover:border-[#2f7bff]">
      <div className="flex aspect-video items-center justify-center rounded-lg bg-black text-sm text-[#8ea2cc]">
        {channel.live ? "LIVE" : "OFFLINE"}
      </div>
      <p className="mt-3 text-sm font-semibold text-white">{channel.title || channel.displayName}</p>
      <p className="text-sm text-[#8ea2cc]">{channel.displayName}</p>
      <span className="mt-2 inline-block rounded-full bg-blue-500/15 px-2 py-0.5 text-[11px] text-blue-200">
        {channel.categoryName ?? "IRL"}
      </span>
    </Link>
  );
}
