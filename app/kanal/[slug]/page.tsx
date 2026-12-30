import { notFound } from "next/navigation";
import { FollowButton } from "@/components/FollowButton";
import { LiveChat } from "@/components/LiveChat";
import { LivePlayer } from "@/components/LivePlayer";
import { getSessionUser } from "@/lib/auth";
import {
  followerCount,
  getChannelBySlug,
  isFollowing,
} from "@/lib/channels";
import { hasDatabaseUrl } from "@/lib/db";
import { hlsPlaybackUrl } from "@/lib/live-config";

export const dynamic = "force-dynamic";

export default async function ChannelPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!hasDatabaseUrl()) {
    notFound();
  }
  const channel = await getChannelBySlug(slug);
  if (!channel || channel.banned) {
    notFound();
  }
  const user = await getSessionUser();
  const following = user ? await isFollowing(user.id, channel.id) : false;
  const followers = await followerCount(channel.id);

  return (
    <main className="mx-auto grid w-full max-w-6xl gap-4 px-0 py-0 lg:grid-cols-[minmax(0,1fr)_22rem] lg:px-6 lg:py-4">
      <section>
        <div className="sticky top-14 z-20 bg-black lg:static">
          <LivePlayer src={hlsPlaybackUrl(channel.ingestId)} live={channel.live} />
        </div>
        <div className="mt-4 flex flex-wrap items-start justify-between gap-3 px-3 lg:px-0">
          <div>
            <p className="text-sm text-[var(--lime)]">
              {channel.live ? "LIVE" : "OFFLINE"}
              {channel.live ? ` · ${channel.viewers} tittare` : ""}
            </p>
            <h1 className="display mt-1 text-3xl text-[var(--paper)] lg:text-4xl">{channel.displayName}</h1>
            <p className="mt-1 text-[var(--soft)]">{channel.title || "Ingen titel"}</p>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {channel.categoryName ?? "Ingen kategori"} · {followers} följare
            </p>
          </div>
          <FollowButton
            channelId={channel.id}
            initialFollowing={following}
            signedIn={Boolean(user)}
          />
        </div>
      </section>
      <div className="px-3 pb-4 lg:px-0 lg:pb-0">
        <LiveChat channel={channel.slug} signedIn={Boolean(user)} isAdmin={Boolean(user?.isAdmin)} />
      </div>
    </main>
  );
}
