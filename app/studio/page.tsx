import Link from "next/link";
import { redirect } from "next/navigation";
import { BrowserBroadcast } from "@/components/BrowserBroadcast";
import { ChannelAvatar } from "@/components/ChannelAvatar";
import { ChannelProfileForm } from "@/components/ChannelProfileForm";
import { CreatorProgramPanel } from "@/components/CreatorProgramPanel";
import { ObsPanel } from "@/components/ObsPanel";
import { getSessionUser } from "@/lib/auth";
import { getReceivedBuyers } from "@/lib/buyers";
import { ensureChannelForUser, followerCount, listCategories } from "@/lib/channels";
import { followerLabel, viewerLabel } from "@/lib/copy";
import { hasDatabaseUrl } from "@/lib/db";
import { liveRtmpUrl } from "@/lib/live-config";
import { createLivekitToken, livekitConfigured, livekitWhipUrl } from "@/lib/livekit";
import {
  getChannelMonetization,
  getCreatorEarnings,
  getEligibilityProgress,
} from "@/lib/monetization";
import { blobUploadsEnabled } from "@/lib/urls";
import { rotateKeyAction, updateChannelAction, updateChannelProfileAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function StudioPage({
  searchParams,
}: {
  searchParams: Promise<{ ansokan?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/logga-in?next=/studio");
  }

  if (!hasDatabaseUrl()) {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-16 text-center">
        <h1 className="display text-4xl">Studion är inte tillgänglig</h1>
        <p className="mt-2 text-[var(--muted)]">Databasen är inte ansluten.</p>
      </main>
    );
  }

  const channel = await ensureChannelForUser(user.id);
  const [categories, followers, receivedBuyers, monetization, progress, earnings, params] =
    await Promise.all([
      listCategories(),
      followerCount(channel.id),
      getReceivedBuyers(user.id),
      getChannelMonetization(channel.id),
      getEligibilityProgress(channel.id),
      getCreatorEarnings(user.id),
      searchParams,
    ]);
  const applyError = params.ansokan;

  const serverUrl = liveRtmpUrl();
  const whipUrl = livekitWhipUrl();
  const obsToken = livekitConfigured()
    ? await createLivekitToken({
        room: channel.slug,
        identity: `publisher-${channel.id}`,
        name: channel.displayName,
        publish: true,
      })
    : null;

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <ChannelAvatar name={channel.displayName} src={channel.avatarUrl} size="lg" />
          <div>
            <p className="eyebrow">Kanalöversikt</p>
            <h1 className="display mt-2 text-4xl text-white">{channel.displayName}</h1>
            <p className="mt-2 text-sm text-[var(--muted)]">
              <span className={`mr-2 inline-flex rounded-md px-2 py-0.5 text-[11px] font-bold ${channel.live ? "bg-rose-600 text-white" : "bg-[#142347] text-[#8ea2cc]"}`}>
                {channel.live ? "LIVE" : "OFFLINE"}
              </span>
              {channel.live ? viewerLabel(channel.viewers) : "Du är offline."} · {followerLabel(followers)}
            </p>
          </div>
        </div>
        <Link href={`/kanal/${channel.slug}`} className="btn-secondary">
          Min kanal
        </Link>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="panel p-4">
          <p className="text-xs uppercase tracking-wider text-[#8ea2cc]">Status</p>
          <p className="mt-2 text-2xl font-bold text-white">{channel.live ? "Live" : "Offline"}</p>
        </div>
        <div className="panel p-4">
          <p className="text-xs uppercase tracking-wider text-[#8ea2cc]">Tittare</p>
          <p className="mt-2 text-2xl font-bold text-white">{channel.live ? channel.viewers : 0}</p>
        </div>
        <div className="panel p-4">
          <p className="text-xs uppercase tracking-wider text-[#8ea2cc]">Följare</p>
          <p className="mt-2 text-2xl font-bold text-white">{followers}</p>
        </div>
        <div className="panel p-4">
          <p className="text-xs uppercase tracking-wider text-[#8ea2cc]">Mottagna Buyers</p>
          <p className="mt-2 text-2xl font-bold text-white">{receivedBuyers}</p>
        </div>
      </section>
      <p className="text-sm text-[#8ea2cc]">
        Mottagna Buyers visar stöd från tittare. De kan inte lösas in mot pengar.
      </p>

      {monetization ? (
        <CreatorProgramPanel
          monetization={monetization}
          progress={progress}
          earnings={earnings}
          applyError={applyError}
        />
      ) : null}

      <form action={updateChannelAction} className="panel space-y-4 p-5">
        <h2 className="text-xl font-bold text-white">Sändningsinfo</h2>
        <label className="block text-sm text-[var(--soft)]">
          Titel
          <input name="title" defaultValue={channel.title} className="field mt-1" />
        </label>
        <label className="block text-sm text-[var(--soft)]">
          Kategori
          <select name="categoryId" defaultValue={channel.categoryId ?? ""} className="field mt-1">
            <option value="">Ingen kategori</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn-primary min-h-11 px-5">
          Spara
        </button>
      </form>

      <ChannelProfileForm
        displayName={channel.displayName}
        about={channel.about}
        avatarUrl={channel.avatarUrl}
        bannerUrl={channel.bannerUrl}
        blobEnabled={blobUploadsEnabled()}
        action={updateChannelProfileAction}
      />

      {serverUrl && channel.streamKey ? (
        <ObsPanel
          serverUrl={serverUrl}
          streamKey={channel.streamKey}
          rotateAction={rotateKeyAction}
          whipUrl={whipUrl}
          whipToken={obsToken}
        />
      ) : (
        <p className="text-sm text-[#8ea2cc]">Streamingnyckeln kan inte visas just nu.</p>
      )}

      <BrowserBroadcast slug={channel.slug} />
      <p className="text-sm text-[#8ea2cc]">
        I Android-appen sänder du med telefonens kamera via Gå live. På iPhone och iPad använder du sändningen i webbläsaren här ovanför.
      </p>
      <p className="text-sm text-[#8ea2cc]">
        Ska du sända från en konsol?{" "}
        <Link href="/ps5" className="font-semibold text-white underline">
          Streama från PS5
        </Link>
      </p>
    </main>
  );
}
