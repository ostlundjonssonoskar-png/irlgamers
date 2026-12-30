import Link from "next/link";
import { CategoryCover } from "@/components/CategoryCover";
import { resolveCategoryCover } from "@/lib/covers";
import { viewerLabel } from "@/lib/copy";
import type { LiveChannel } from "@/lib/channels";

export function ChannelCard({ channel }: { channel: LiveChannel }) {
  const cover = channel.categorySlug
    ? resolveCategoryCover(channel.categorySlug)
    : null;

  return (
    <Link href={`/kanal/${channel.slug}`} className="channel-card group">
      <div className="relative overflow-hidden rounded-lg bg-black">
        <div className="aspect-video">
          {cover ? (
            <CategoryCover
              src={cover}
              name={channel.categoryName ?? channel.displayName}
              className="h-full w-full object-cover opacity-80 transition duration-300 group-hover:scale-[1.03] group-hover:opacity-100"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-[#8ea2cc]">
              {channel.displayName}
            </div>
          )}
        </div>
        <span className={`live-badge ${channel.live ? "live-badge-on" : ""}`}>
          {channel.live ? "LIVE" : "OFFLINE"}
        </span>
        {channel.live ? (
          <span className="viewer-badge">{viewerLabel(channel.viewers)}</span>
        ) : null}
      </div>
      <p className="mt-3 truncate text-sm font-semibold text-white">
        {channel.title || channel.displayName}
      </p>
      <p className="truncate text-sm text-[#8ea2cc]">{channel.displayName}</p>
      <span className="mt-2 inline-block rounded-full bg-blue-500/15 px-2 py-0.5 text-[11px] text-blue-200">
        {channel.categoryName ?? "IRL"}
      </span>
    </Link>
  );
}
