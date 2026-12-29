import Link from "next/link";
import { ChannelCard } from "@/components/ChannelCard";
import { getSessionUser } from "@/lib/auth";
import { listLiveChannels, searchChannels } from "@/lib/channels";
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
  const results = q && hasDatabaseUrl() ? await searchChannels(q).catch(() => []) : [];

  return (
    <main className="mx-auto max-w-[1600px] space-y-10 px-4 py-6 sm:px-6 lg:px-8">
      <section className="relative overflow-hidden rounded-2xl border border-blue-400/20 bg-[radial-gradient(ellipse_at_top_left,rgba(47,123,255,0.45),transparent_55%),linear-gradient(180deg,#0d1d45,#071026)] px-6 py-14 sm:px-12">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(47,123,255,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(47,123,255,0.08)_1px,transparent_1px)] bg-[size:40px_40px]" />
        <div className="relative max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-200">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-blue-400" />
            {live.length === 0 ? "Ingen sänder just nu" : `${live.length} live nu`}
          </span>
          <h1 className="mt-5 text-4xl font-black tracking-tight text-white sm:text-5xl">
            Titta och sänd <span className="text-blue-400">IRL live</span>
          </h1>
          <p className="mt-4 text-base leading-7 text-slate-300">
            Följ dina favoriter, chatta i realtid och gå live själv med OBS Studio via RTMPS.
            Du kan titta utan konto — skapa ett för att följa och chatta.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href={user ? "/studio" : "/skapa-konto"}
              className="rounded-lg bg-[#2f7bff] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4a8dff]"
            >
              {user ? "Öppna kontrollpanelen" : "Skapa konto gratis"}
            </Link>
            {!user ? (
              <Link href="/logga-in" className="rounded-lg border border-blue-400/30 px-5 py-2.5 text-sm font-semibold text-blue-100 hover:bg-blue-500/10">
                Logga in
              </Link>
            ) : null}
          </div>
        </div>
      </section>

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

      <section>
        <h2 className="mb-4 text-xl font-bold text-white">
          Live just nu <span className="text-blue-400">·</span>{" "}
          <span className="text-slate-400">{live.length}</span>
        </h2>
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

      <section className="grid gap-4 md:grid-cols-3">
        {[
          ["Gå live med OBS", "Hämta din RTMPS-server och streamingnyckel i kontrollpanelen och klistra in dem i OBS Studio."],
          ["Följ kanaler", "Följ dina favoriter så syns de överst i sidomenyn när de är live."],
          ["Chatta live", "Skriv i chatten i realtid med streamern och andra tittare."],
        ].map(([title, text]) => (
          <div key={title} className="card">
            <h3 className="font-semibold text-white">{title}</h3>
            <p className="mt-1 text-sm leading-6 text-slate-400">{text}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
