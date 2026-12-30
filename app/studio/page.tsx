import Link from "next/link";
import { redirect } from "next/navigation";
import { BrowserBroadcast } from "@/components/BrowserBroadcast";
import { ObsPanel } from "@/components/ObsPanel";
import { getSessionUser } from "@/lib/auth";
import { getChannelByUserId, listCategories } from "@/lib/channels";
import { hasDatabaseUrl } from "@/lib/db";
import { createLivekitToken, livekitConfigured, livekitWhipUrl } from "@/lib/livekit";
import { createChannelAction, updateChannelAction } from "./actions";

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
        <h1 className="display text-4xl text-white">Skapa kanal</h1>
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
        <p className="mt-4 text-sm text-[#8ea2cc]">
          Ska du sända från en konsol?{" "}
          <Link href="/ps5" className="font-semibold text-white underline">
            Streama från PS5
          </Link>
        </p>
      </main>
    );
  }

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
      <div>
        <p className="eyebrow">Studio</p>
        <h1 className="display mt-2 text-4xl text-white sm:text-5xl">{channel.displayName}</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          <span className={`mr-2 inline-flex rounded-md px-2 py-0.5 text-[11px] font-bold ${channel.live ? "bg-rose-600 text-white" : "bg-[#142347] text-[#8ea2cc]"}`}>
            {channel.live ? "LIVE" : "OFFLINE"}
          </span>
          {channel.live ? "Du är live." : "Du är offline."}{" "}
          <Link href={`/kanal/${channel.slug}`} className="text-[var(--lime)]">
            Öppna kanalen
          </Link>
          {" · "}
          <Link href="/ps5" className="text-[var(--lime)]">
            Streama från PS5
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

      {whipUrl && obsToken ? (
        <ObsPanel whipUrl={whipUrl} token={obsToken} />
      ) : (
        <p className="text-sm text-[#8ea2cc]">LiveKit är inte konfigurerat, så OBS kan inte anslutas än.</p>
      )}

      <BrowserBroadcast slug={channel.slug} />
      <p className="text-sm text-[#8ea2cc]">
        I Android-appen sänder du med telefonens kamera via Gå live. På iPhone och iPad använder du sändningen i webbläsaren här ovanför.
      </p>
    </main>
  );
}
