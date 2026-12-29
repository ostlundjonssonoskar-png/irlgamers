import Link from "next/link";
import { ChannelCard } from "@/components/ChannelCard";
import { getSessionUser } from "@/lib/auth";
import { listCategories, listLiveChannels, searchChannels } from "@/lib/channels";
import { hasDatabaseUrl } from "@/lib/db";
import { mediaServerConfigured } from "@/lib/live-config";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await getSessionUser();
  const params = await searchParams;
  const q = params.q?.trim() ?? "";

  if (!hasDatabaseUrl()) {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-16 text-center">
        <h1 className="display text-5xl text-[var(--paper)]">IRLGamers Live</h1>
        <p className="mt-3 text-[var(--muted)]">Databasen är inte ansluten.</p>
      </main>
    );
  }

  const [live, categories, results] = await Promise.all([
    listLiveChannels(),
    listCategories(),
    q ? searchChannels(q) : Promise.resolve([]),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8">
      <section>
        <p className="eyebrow">IRLGamers / Live</p>
        <h1 className="display mt-2 text-5xl text-[var(--paper)] sm:text-7xl">Vem är live</h1>
        <p className="mt-3 max-w-2xl text-[var(--soft)]">
          Titta gratis på livesändningar. Logga in för att chatta, följa kanaler och sända själv.
        </p>
        {user ? (
          <Link href="/studio" className="btn-primary mt-5 inline-flex min-h-11 items-center px-5">
            Gå live
          </Link>
        ) : (
          <Link href="/skapa-konto" className="btn-primary mt-5 inline-flex min-h-11 items-center px-5">
            Skapa konto
          </Link>
        )}
      </section>

      {q ? (
        <section>
          <h2 className="display text-3xl text-[var(--paper)]">Sökresultat</h2>
          {results.length === 0 ? (
            <p className="mt-3 text-[var(--muted)]">Inga kanaler matchade sökningen.</p>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((channel) => (
                <ChannelCard key={channel.id} channel={channel} />
              ))}
            </div>
          )}
        </section>
      ) : null}

      <section>
        <h2 className="display text-3xl text-[var(--paper)]">Live nu</h2>
        {!mediaServerConfigured() ? (
          <p className="mt-3 text-[var(--muted)]">
            Ingen sänder just nu. Mediaservern är inte ansluten ännu.
          </p>
        ) : live.length === 0 ? (
          <p className="mt-3 text-[var(--muted)]">Ingen sänder just nu.</p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {live.map((channel) => (
              <ChannelCard key={channel.id} channel={channel} />
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="flex items-end justify-between gap-3">
          <h2 className="display text-3xl text-[var(--paper)]">Kategorier</h2>
          <Link href="/kategorier" className="text-sm text-[var(--lime)]">
            Visa alla
          </Link>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/kategori/${category.slug}`}
              className="flex min-h-24 items-end border border-[var(--line)] bg-[linear-gradient(180deg,#1b2118,#0d0f0c)] p-3 text-[var(--paper)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--lime)]"
            >
              {category.name}
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
