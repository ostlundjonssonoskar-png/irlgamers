import Link from "next/link";
import { FilmCard } from "@/components/FilmCard";
import { FilmRow } from "@/components/FilmRow";
import { getSessionUser } from "@/lib/auth";
import { hasDatabaseUrl } from "@/lib/db";
import { getFeaturedFilm, listFilms, type Film } from "@/lib/films";
import {
  listContinueWatching,
  listFavoriteFilms,
  listFavoriteIds,
} from "@/lib/library";

export const dynamic = "force-dynamic";

type HomeProps = {
  searchParams: Promise<{ q?: string; genre?: string }>;
};

function groupByGenre(films: Film[]): Array<[string, Film[]]> {
  const groups = new Map<string, Film[]>();
  for (const film of films) {
    const current = groups.get(film.genre) ?? [];
    current.push(film);
    groups.set(film.genre, current);
  }
  return Array.from(groups.entries());
}

export default async function HomePage({ searchParams }: HomeProps) {
  const user = await getSessionUser();
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const genre = params.genre?.trim() ?? "";

  if (!user) {
    return (
      <main className="hero-landing flex flex-1 flex-col justify-center px-5 py-16 sm:px-10 lg:px-16">
        <div className="mx-auto grid w-full max-w-6xl gap-12 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-end">
          <section className="max-w-3xl">
            <p className="eyebrow">IRLGamers / Filmer</p>
            <h1 className="display mt-6 text-[clamp(64px,12vw,128px)] leading-[0.88] text-[var(--paper)]">
              Tryck play.
              <br />
              Kvällen
              <br />
              <span className="text-[var(--lime)]">är din.</span>
            </h1>
            <p className="mt-6 max-w-md text-base leading-7 text-[var(--soft)]">
              Filmer för soffan, storskärmen och kvällarna när spelet är slut.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/skapa-konto" className="btn-primary w-full sm:w-auto">
                Skapa konto →
              </Link>
              <Link href="/logga-in" className="btn-secondary w-full sm:w-auto">
                Logga in
              </Link>
            </div>
            <p className="mt-4 text-sm text-[var(--muted)]">
              Från 29 kr / månad · Avsluta när du vill
            </p>
          </section>
          <ol className="space-y-5 border-t border-[var(--line)] pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <li>
              <p className="text-sm font-semibold text-[var(--paper)]">01 Utvalt bibliotek</p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                En katalog med filmer att välja bland, utan onödigt krångel.
              </p>
            </li>
            <li>
              <p className="text-sm font-semibold text-[var(--paper)]">02 Tre bildlägen</p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                720p, 1080p eller 4K beroende på vilken plan du väljer.
              </p>
            </li>
            <li>
              <p className="text-sm font-semibold text-[var(--paper)]">03 Fri uppsägning</p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Byt plan eller avsluta vid periodens slut direkt på sajten.
              </p>
            </li>
          </ol>
        </div>
      </main>
    );
  }

  let films: Film[] = [];
  let featured: Film | null = null;
  let continueWatching: Film[] = [];
  let favorites: Film[] = [];
  let favoriteIds = new Set<string>();
  let dbError = false;

  if (!hasDatabaseUrl()) {
    dbError = true;
  } else {
    try {
      const [filmRows, featuredFilm, continueRows, favoriteRows, favoriteIdSet] =
        await Promise.all([
          listFilms({ q: q || undefined, genre: genre || undefined }),
          getFeaturedFilm(),
          listContinueWatching(user.id),
          listFavoriteFilms(user.id),
          listFavoriteIds(user.id),
        ]);
      films = filmRows;
      featured = featuredFilm;
      continueWatching = continueRows;
      favorites = favoriteRows;
      favoriteIds = favoriteIdSet;
    } catch {
      dbError = true;
    }
  }

  const searching = Boolean(q || genre);
  const heroImage = featured?.backdropUrl || featured?.posterUrl;

  return (
    <main className="flex flex-1 flex-col">
      {featured && !searching ? (
        <section
          className="hero-home"
          style={{ backgroundImage: `url(${heroImage})` }}
        >
          <div className="hero-home-copy">
            <p className="text-xs font-bold uppercase tracking-[1.8px] text-[var(--lime)]">
              {featured.genre}
            </p>
            <h1 className="display mt-3 max-w-xl text-[clamp(48px,12vw,92px)] leading-[0.88] text-[var(--paper)]">
              {featured.title}
            </h1>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={`/film/${featured.id}?play=1`} className="btn-primary">
                ▶ Spela filmen
              </Link>
              <Link href={`/film/${featured.id}`} className="btn-secondary">
                Mer info
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      <div className="flex flex-1 flex-col gap-8 py-8">
        {dbError ? (
          <div className="panel mx-4 px-6 py-12 text-center sm:mx-8">
            <h2 className="display text-4xl text-[var(--paper)]">Katalogen är inte tillgänglig just nu</h2>
            <p className="mt-2 text-[var(--muted)]">
              Databasen är inte ansluten. När sajten är konfigurerad dyker filmerna upp här.
            </p>
          </div>
        ) : films.length === 0 && !searching ? (
          <div className="panel mx-4 border-dashed px-6 py-16 text-center sm:mx-8">
            <h2 className="display text-4xl text-[var(--paper)]">Katalogen är tom än så länge</h2>
            <p className="mx-auto mt-2 max-w-lg text-[var(--muted)]">
              Här kommer filmerna att synas när de har lagts till. Titta in igen snart.
            </p>
          </div>
        ) : searching ? (
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-8">
            {films.length === 0 ? (
              <div className="panel border-dashed px-6 py-16 text-center">
                <h2 className="display text-4xl text-[var(--paper)]">Inga filmer matchade sökningen</h2>
                <Link href="/" className="mt-5 inline-block text-[var(--lime)] hover:underline">
                  Visa alla filmer
                </Link>
              </div>
            ) : (
              <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {films.map((film) => (
                  <FilmCard
                    key={film.id}
                    film={film}
                    favorite={favoriteIds.has(film.id)}
                  />
                ))}
              </section>
            )}
          </div>
        ) : (
          <>
            <FilmRow
              title="Fortsätt titta"
              films={continueWatching}
              favoriteIds={favoriteIds}
            />
            <FilmRow
              title="Nyligen tillagda"
              films={films}
              favoriteIds={favoriteIds}
            />
            <FilmRow title="Favoriter" films={favorites} favoriteIds={favoriteIds} />
            {groupByGenre(films).map(([genreName, genreFilms]) => (
              <FilmRow
                key={genreName}
                title={genreName}
                films={genreFilms}
                favoriteIds={favoriteIds}
              />
            ))}
          </>
        )}
      </div>
    </main>
  );
}
