import Link from "next/link";
import { ChannelCard } from "@/components/ChannelCard";
import { GoLiveLink } from "@/components/GoLiveLink";
import { getSessionUser } from "@/lib/auth";
import { listCategories, listFollowedChannels, listLiveChannels, searchChannels } from "@/lib/channels";
import { hasDatabaseUrl } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await getSessionUser();
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const live = hasDatabaseUrl() ? await listLiveChannels().catch(() => []) : [];
  const categories = hasDatabaseUrl() ? await listCategories().catch(() => []) : [];
  const following =
    user && hasDatabaseUrl() ? await listFollowedChannels(user.id).catch(() => []) : [];
  const followedLive = following.filter((channel) => channel.live);
  const results = q && hasDatabaseUrl() ? await searchChannels(q).catch(() => []) : [];

  return (
    <main className="mx-auto max-w-[1600px] space-y-8 px-4 py-5 sm:px-6 lg:px-8">
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#8ea2cc]">IRLGamers</p>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-white sm:text-4xl">Live just nu</h1>
          <p className="mt-2 text-sm text-slate-300">
            {live.length === 0
              ? "Ingen sänder just nu."
              : live.length === 1
                ? "1 kanal sänder live."
                : `${live.length} kanaler sänder live.`}
          </p>
        </div>
        <GoLiveLink
          href={user ? "/studio" : "/logga-in?next=/studio"}
          className="rounded-lg bg-[#2f7bff] px-4 py-2.5 text-sm font-semibold text-white"
        >
          Gå live
        </GoLiveLink>
      </section>

      <form className="max-w-md" action="/">
        <label className="sr-only" htmlFor="home-search">
          Sök kanaler
        </label>
        <input
          id="home-search"
          name="q"
          defaultValue={q}
          placeholder="Sök kanaler"
          className="field"
        />
      </form>

      {q ? (
        <section>
          <h2 className="mb-4 text-xl font-bold text-white">Sökresultat</h2>
          {results.length === 0 ? (
            <p className="text-sm text-[#8ea2cc]">Inga kanaler matchade sökningen.</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {results.map((channel) => (
                <ChannelCard key={channel.id} channel={channel} />
              ))}
            </div>
          )}
        </section>
      ) : null}

      {followedLive.length > 0 ? (
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-white">Följer som är live</h2>
            <Link href="/foljer" className="text-sm text-[#8ea2cc]">
              Visa alla
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {followedLive.map((channel) => (
              <ChannelCard key={channel.id} channel={channel} />
            ))}
          </div>
        </section>
      ) : null}

      <section>
        {live.length === 0 ? (
          <p className="rounded-[10px] border border-dashed border-blue-400/20 px-5 py-10 text-center text-sm text-slate-400">
            När någon går live dyker kanalen upp här automatiskt.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {live.map((channel) => (
              <ChannelCard key={channel.id} channel={channel} />
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-white">Kategorier</h2>
          <Link href="/kategorier" className="text-sm text-[#8ea2cc]">
            Visa alla
          </Link>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/kategori/${category.slug}`}
              className="shrink-0 rounded-full border border-[#2a3f75] bg-[#142347] px-4 py-2 text-sm text-white"
            >
              {category.name}
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
