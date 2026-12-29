import Link from "next/link";
import { notFound } from "next/navigation";
import { WatchExperience } from "@/components/WatchExperience";
import { getSessionUser } from "@/lib/auth";
import { hasDatabaseUrl } from "@/lib/db";
import { getFilm } from "@/lib/films";
import { pickPlaybackUrl, playbackMaxHeight } from "@/lib/playback";
import { getPlan } from "@/lib/plans";
import { getAdCreative } from "@/lib/settings";
import { getWatchProgress } from "@/lib/library";
import {
  getSubscriptionForUser,
  isActiveSubscription,
} from "@/lib/subscriptions";

export const dynamic = "force-dynamic";

type WatchPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ play?: string }>;
};

export default async function WatchPage({ params, searchParams }: WatchPageProps) {
  const { id } = await params;
  const query = await searchParams;

  if (!hasDatabaseUrl()) {
    return (
      <main className="mx-auto w-full max-w-4xl px-4 py-16 text-center">
        <h1 className="display text-4xl text-[var(--paper)]">Filmen kan inte visas just nu</h1>
        <p className="mt-2 text-[var(--muted)]">Databasen är inte ansluten.</p>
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
    const startTime = await getWatchProgress(user.id, film.id);
    player = (
      <WatchExperience
        src={src}
        title={film.title}
        poster={film.posterUrl}
        maxHeight={maxHeight}
        ad={ad}
        filmId={film.id}
        startTime={startTime}
        autoPlay={query.play === "1"}
      />
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-5 py-10 sm:px-8">
      <Link href="/" className="text-sm text-[var(--lime)] hover:underline">
        ← Tillbaka till katalogen
      </Link>
      <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
        <div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--panel-2)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={film.posterUrl}
            alt={`Affisch för ${film.title}`}
            className="aspect-[2/3] w-full object-cover"
          />
        </div>
        <div className="space-y-4">
          <div>
            <p className="eyebrow">
              {film.genre} · {film.year}
            </p>
            <h1 className="display mt-4 text-5xl text-[var(--paper)] sm:text-6xl">
              {film.title}
            </h1>
          </div>
          <p className="max-w-2xl leading-7 text-[var(--soft)]">{film.description}</p>
        </div>
      </div>

      {player ? (
        player
      ) : user ? (
        <div className="panel px-6 py-10 text-center">
          <h2 className="display text-4xl text-[var(--paper)]">Välj en plan för att titta</h2>
          <p className="mx-auto mt-2 max-w-lg text-[var(--muted)]">
            Du behöver en aktiv prenumeration för att spela upp filmen.
          </p>
          <Link href="/prenumeration" className="btn-primary mt-5">
            Se planerna
          </Link>
        </div>
      ) : (
        <div className="panel px-6 py-10 text-center">
          <h2 className="display text-4xl text-[var(--paper)]">Logga in för att titta</h2>
          <p className="mx-auto mt-2 max-w-lg text-[var(--muted)]">
            Du behöver ett konto och en prenumeration för att spela upp filmen.
          </p>
          <div className="mt-5 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href={`/logga-in?next=/film/${film.id}`} className="btn-primary">
              Logga in
            </Link>
            <Link href="/skapa-konto" className="btn-secondary">
              Skapa konto
            </Link>
          </div>
        </div>
      )}
    </main>
  );
}
