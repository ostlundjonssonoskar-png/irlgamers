import Link from "next/link";
import { redirect } from "next/navigation";
import { BrowserBroadcast } from "@/components/BrowserBroadcast";
import { getSessionUser } from "@/lib/auth";
import { getChannelByUserId, listCategories } from "@/lib/channels";
import { hasDatabaseUrl } from "@/lib/db";
import { liveRtmpUrl, mediaServerConfigured, whipPublishUrl } from "@/lib/live-config";
import { createChannelAction, rotateKeyAction, updateChannelAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function StudioPage() {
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

  const channel = await getChannelByUserId(user.id);
  const categories = await listCategories();

  if (!channel) {
    return (
      <main className="mx-auto w-full max-w-lg px-4 py-12">
        <h1 className="display text-5xl text-[var(--paper)]">Skapa kanal</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Välj ett kanalnamn. Du får sedan en privat streamnyckel för OBS.
        </p>
        <form action={createChannelAction} className="panel mt-6 space-y-4 p-5">
          <label className="block text-sm text-[var(--soft)]">
            Visningsnamn
            <input name="displayName" required className="field mt-1" />
          </label>
          <label className="block text-sm text-[var(--soft)]">
            Kanaladress
            <input name="slug" className="field mt-1" placeholder="mitt-namn" />
          </label>
          <button type="submit" className="btn-primary min-h-11 w-full">
            Skapa kanal
          </button>
        </form>
      </main>
    );
  }

  const rtmp = liveRtmpUrl();
  const whip = whipPublishUrl(channel.slug);

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8">
      <div>
        <p className="eyebrow">Studio</p>
        <h1 className="display mt-2 text-5xl text-[var(--paper)]">{channel.displayName}</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          {channel.live ? "Du är live." : "Du är offline."}{" "}
          <Link href={`/kanal/${channel.slug}`} className="text-[var(--lime)]">
            Öppna kanalen
          </Link>
        </p>
      </div>

      <form action={updateChannelAction} className="panel space-y-4 p-5">
        <label className="block text-sm text-[var(--soft)]">
          Visningsnamn
          <input name="displayName" defaultValue={channel.displayName} className="field mt-1" />
        </label>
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

      <section className="panel space-y-3 p-5">
        <h2 className="display text-3xl text-[var(--paper)]">OBS</h2>
        {mediaServerConfigured() && rtmp && channel.streamKey ? (
          <>
            <p className="text-sm text-[var(--muted)]">
              Server och streamnyckel. Dela aldrig nyckeln. Den syns inte i uppspelningsadresser.
            </p>
            <p className="text-sm text-[var(--soft)]">Server</p>
            <code className="block break-all text-sm text-[var(--lime)]">{rtmp}</code>
            <p className="text-sm text-[var(--soft)]">Streamnyckel</p>
            <code className="block break-all text-sm text-[var(--lime)]">
              {channel.slug}?user={channel.slug}&pass={channel.streamKey}
            </code>
            <form action={rotateKeyAction}>
              <button type="submit" className="btn-secondary min-h-11 px-4">
                Byt streamnyckel
              </button>
            </form>
          </>
        ) : (
          <p className="text-sm text-[var(--muted)]">
            Mediaservern är inte konfigurerad ännu. Streamuppgifter visas när den är ansluten.
          </p>
        )}
      </section>

      {channel.streamKey ? (
        <BrowserBroadcast whipUrl={whip} streamKey={channel.streamKey} slug={channel.slug} />
      ) : null}
    </main>
  );
}
