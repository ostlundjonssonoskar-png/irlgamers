import Link from "next/link";
import { notFound } from "next/navigation";
import { WatchExperience } from "@/components/WatchExperience";
import { getSessionUser } from "@/lib/auth";
import { hasDatabaseUrl } from "@/lib/db";
import { getFilm } from "@/lib/films";
import { pickPlaybackUrl, playbackMaxHeight } from "@/lib/playback";
import { getPlan } from "@/lib/plans";
import { getAdCreative } from "@/lib/settings";
import {
  getSubscriptionForUser,
  isActiveSubscription,
} from "@/lib/subscriptions";

export const dynamic = "force-dynamic";

type WatchPageProps = {
  params: Promise<{ id: string }>;
};

export default async function WatchPage({ params }: WatchPageProps) {
  const { id } = await params;

  if (!hasDatabaseUrl()) {
    return (
      <main className="mx-auto w-full max-w-4xl px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold text-white">Filmen kan inte visas just nu</h1>
        <p className="mt-2 text-zinc-400">Databasen är inte ansluten.</p>
      </main>
    );
  }

  const film = await getFilm(id);
  if (!film) {
    notFound();
  }

  const user = await getSessionUser();
  const subscription = user ? await getSubscriptionForUser(user.id) : null;
  const hasAccess = Boolean(
    user && (user.isAdmin || isActiveSubscription(subscription)),
  );

  let player = null;
  if (hasAccess && user) {
    const maxHeight = user.isAdmin
      ? playbackMaxHeight("admin")
      : playbackMaxHeight(subscription!.plan);
    const src = pickPlaybackUrl(film, maxHeight);
    const plan = subscription ? getPlan(subscription.plan) : null;
    const wantsAd = Boolean(!user.isAdmin && plan?.ads);
    const ad = wantsAd ? await getAdCreative() : null;
    player = (
      <WatchExperience
        src={src}
        title={film.title}
        poster={film.posterUrl}
        maxHeight={maxHeight}
        ad={ad}
      />
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
      <Link href="/" className="text-sm text-amber-300 hover:underline">
        ← Tillbaka till katalogen
      </Link>
      <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-zinc-900">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={film.posterUrl}
            alt={`Affisch för ${film.title}`}
            className="aspect-[2/3] w-full object-cover"
          />
        </div>
        <div className="space-y-4">
          <div>
            <p className="text-sm uppercase tracking-wide text-amber-300">
              {film.genre} · {film.year}
            </p>
            <h1 className="mt-1 text-3xl font-semibold text-white sm:text-4xl">
              {film.title}
            </h1>
          </div>
          <p className="max-w-2xl leading-7 text-zinc-300">{film.description}</p>
        </div>
      </div>

      {player ? (
        player
      ) : user ? (
        <div className="rounded-2xl border border-white/10 bg-[#12141c] px-6 py-10 text-center">
          <h2 className="text-xl font-semibold text-white">Välj en plan för att titta</h2>
          <p className="mx-auto mt-2 max-w-lg text-zinc-400">
            Du behöver en aktiv prenumeration för att spela upp filmen.
          </p>
          <Link
            href="/prenumeration"
            className="mt-5 inline-block rounded-full bg-amber-400 px-5 py-2.5 font-semibold text-black hover:bg-amber-300"
          >
            Se planerna
          </Link>
        </div>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-[#12141c] px-6 py-10 text-center">
          <h2 className="text-xl font-semibold text-white">Logga in för att titta</h2>
          <p className="mx-auto mt-2 max-w-lg text-zinc-400">
            Du behöver ett konto och en prenumeration för att spela upp filmen.
          </p>
          <div className="mt-5 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href={`/logga-in?next=/film/${film.id}`}
              className="rounded-full bg-amber-400 px-5 py-2.5 font-semibold text-black hover:bg-amber-300"
            >
              Logga in
            </Link>
            <Link
              href="/skapa-konto"
              className="rounded-full border border-white/15 px-5 py-2.5 text-white hover:bg-white/5"
            >
              Skapa konto
            </Link>
          </div>
        </div>
      )}
    </main>
  );
}
