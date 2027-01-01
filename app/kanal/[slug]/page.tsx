import { notFound } from "next/navigation";
import { ChannelAdSlot } from "@/components/ChannelAdSlot";
import { ChannelAvatar } from "@/components/ChannelAvatar";
import { ChannelSubscribeButton } from "@/components/ChannelSubscribeButton";
import { FollowButton } from "@/components/FollowButton";
import { LiveChat } from "@/components/LiveChat";
import { LivePlayer } from "@/components/LivePlayer";
import { LiveViewerCount } from "@/components/LiveViewerCount";
import { MuxPlayerFrame } from "@/components/MuxPlayerFrame";
import { getSessionUser } from "@/lib/auth";
import { getBuyersWallet, getReceivedBuyers } from "@/lib/buyers";
import {
  getChannelSubscription,
  isActiveChannelSubscription,
} from "@/lib/channel-subscriptions";
import {
  followerCount,
  getChannelBySlug,
  isFollowing,
} from "@/lib/channels";
import { followerLabel } from "@/lib/copy";
import {
  channelSubPriceLabel,
  paidChannelSubscriptionsEnabled,
} from "@/lib/creator-program";
import { hasDatabaseUrl } from "@/lib/db";
import { hlsPlaybackUrl } from "@/lib/live-config";
import { getChannelMonetization } from "@/lib/monetization";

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
  const received = await getReceivedBuyers(channel.userId);
  const wallet = user ? await getBuyersWallet(user.id) : null;
  const ownChannel = Boolean(user && user.id === channel.userId);
  const monetization = await getChannelMonetization(channel.id);
  const approved = monetization?.status === "approved";
  const paidSubsOpen = paidChannelSubscriptionsEnabled();
  const channelSub =
    user && approved ? await getChannelSubscription(user.id, channel.id) : null;
  const alreadySubscribed = isActiveChannelSubscription(channelSub);

  return (
    <main className="mx-auto grid w-full max-w-6xl gap-4 px-0 py-0 lg:grid-cols-[minmax(0,1fr)_22rem] lg:px-6 lg:py-4">
      <section>
        <div
          className="h-28 bg-[#0b1328] bg-cover bg-center sm:h-40 lg:rounded-t-xl"
          style={
            channel.bannerUrl
              ? { backgroundImage: `url(${channel.bannerUrl})` }
              : { backgroundImage: "radial-gradient(ellipse at top, rgba(47,123,255,0.35), transparent 60%), linear-gradient(#0b1328, #060b18)" }
          }
        />
        <div className="sticky top-14 z-20 overflow-hidden bg-black lg:static">
          {channel.muxLive && channel.muxPlaybackId ? (
            <MuxPlayerFrame
              playbackId={channel.muxPlaybackId}
              title={channel.title || channel.displayName}
              viewerUserId={user?.id}
            />
          ) : (
            <LivePlayer slug={channel.slug} live={channel.live} hlsSrc={hlsPlaybackUrl(channel.ingestId)} />
          )}
        </div>
        <div className="mt-4 flex flex-wrap items-start justify-between gap-3 px-3 lg:px-0">
          <div className="flex min-w-0 items-start gap-3">
            <ChannelAvatar name={channel.displayName} src={channel.avatarUrl} size="lg" />
            <div className="min-w-0">
              <LiveViewerCount slug={channel.slug} initialLive={channel.live} initialViewers={channel.viewers} />
              <h1 className="display mt-2 text-3xl text-white lg:text-4xl">{channel.displayName}</h1>
              <p className="mt-1 text-[#c5d4f2]">{channel.title || "Ingen titel"}</p>
              <p className="mt-1 text-sm text-[#8ea2cc]">
                {channel.categoryName ?? "Ingen kategori"} · {followerLabel(followers)} · {received} mottagna Buyers
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-start gap-2">
            {approved && paidSubsOpen && !ownChannel ? (
              <ChannelSubscribeButton
                slug={channel.slug}
                priceLabel={channelSubPriceLabel()}
                signedIn={Boolean(user)}
                alreadySubscribed={alreadySubscribed}
              />
            ) : null}
            <FollowButton
              channelId={channel.id}
              initialFollowing={following}
              signedIn={Boolean(user)}
            />
          </div>
        </div>
        <ChannelAdSlot approved={approved} />
        <section className="mx-3 mt-5 rounded-xl border border-[#1c2c56] bg-[#0f1a36] p-4 lg:mx-0">
          <h2 className="text-sm font-semibold text-white">Om {channel.displayName}</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#c5d4f2]">
            {channel.about || "Kanalen har ingen beskrivning än."}
          </p>
          {!channel.live ? (
            <p className="mt-3 text-sm text-[#8ea2cc]">
              Kanalen är offline just nu. Du kan följa den och skriva i chatten medan du väntar på nästa sändning.
            </p>
          ) : null}
        </section>
      </section>
      <div className="px-3 pb-4 lg:px-0 lg:pb-0">
        <LiveChat
          channel={channel.slug}
          signedIn={Boolean(user)}
          isAdmin={Boolean(user?.isAdmin)}
          canSendBuyers={Boolean(user) && !ownChannel}
          initialBalance={wallet?.balance ?? 0}
        />
      </div>
    </main>
  );
}
