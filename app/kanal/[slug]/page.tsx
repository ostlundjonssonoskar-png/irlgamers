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
import { followerLabel, viewerLabel } from "@/lib/copy";
import { hasDatabaseUrl } from "@/lib/db";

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
        <div className="sticky top-14 z-20 overflow-hidden bg-black lg:static lg:rounded-xl">
          <LivePlayer slug={channel.slug} live={channel.live} />
        </div>
        <div className="mt-4 flex flex-wrap items-start justify-between gap-3 px-3 lg:px-0">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold tracking-wide ${channel.live ? "bg-rose-600 text-white" : "bg-[#142347] text-[#8ea2cc]"}`}>
                {channel.live ? "LIVE" : "OFFLINE"}
              </span>
              {channel.live ? (
                <span className="text-sm text-[#8ea2cc]">{viewerLabel(channel.viewers)}</span>
              ) : null}
            </div>
            <h1 className="display mt-2 text-3xl text-white lg:text-4xl">{channel.displayName}</h1>
            <p className="mt-1 text-[#c5d4f2]">{channel.title || "Ingen titel"}</p>
            <p className="mt-1 text-sm text-[#8ea2cc]">
              {channel.categoryName ?? "Ingen kategori"} · {followerLabel(followers)}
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
