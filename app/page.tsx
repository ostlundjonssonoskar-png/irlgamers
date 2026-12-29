import Link from "next/link";
import { FilmCard } from "@/components/FilmCard";
import { FilmRow } from "@/components/FilmRow";
import { getSessionUser } from "@/lib/auth";
import { GENRES } from "@/lib/constants";
import { hasDatabaseUrl } from "@/lib/db";
import { listFilms, listGenres, type Film } from "@/lib/films";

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
  let genres: string[] = [...GENRES];
  let dbError = false;

  if (!hasDatabaseUrl()) {
    dbError = true;
  } else {
    try {
      const [filmRows, genreRows] = await Promise.all([
        listFilms({ q: q || undefined, genre: genre || undefined }),
        listGenres(),
      ]);
      films = filmRows;
      genres = Array.from(new Set([...GENRES, ...genreRows]));
    } catch {
      dbError = true;
    }
  }

  const featured = films[0];
  const searching = Boolean(q || genre);

  return (
    <main className="flex flex-1 flex-col">
      {featured && !searching ? (
        <section className="hero-feature flex items-end px-5 py-12 sm:px-10 lg:px-16">
          <div
            className="hero-feature-bg"
            style={{ backgroundImage: `url(${featured.posterUrl})` }}
          />
          <div className="mx-auto flex w-full max-w-6xl items-end justify-between gap-10">
            <div className="max-w-2xl">
              <p className="eyebrow">IRLGamers väljer</p>
              <h1 className="display mt-4 text-[clamp(48px,8vw,96px)] leading-[0.9] text-[var(--paper)]">
                {featured.title}
              </h1>
              <p className="mt-4 max-w-xl text-[var(--soft)]">{featured.description}</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href={`/film/${featured.id}`} className="btn-primary">
                  Spela filmen
                </Link>
                <Link href="/prenumeration" className="btn-secondary">
                  Din plan
                </Link>
              </div>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={featured.posterUrl}
              alt=""
              className="hidden w-[220px] rounded-2xl object-cover shadow-2xl lg:block"
            />
          </div>
        </section>
      ) : null}

      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-5 py-10 sm:px-8">
        <form className="grid gap-3 panel p-4 sm:grid-cols-[1fr_12rem_auto]">
          <label className="block">
            <span className="sr-only">Sök filmer</span>
            <input
              name="q"
              defaultValue={q}
              placeholder="Sök efter titel eller beskrivning"
              className="field"
            />
          </label>
          <label className="block">
            <span className="sr-only">Genre</span>
            <select name="genre" defaultValue={genre} className="field">
              <option value="">Alla genrer</option>
              {genres.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="btn-primary">
            Sök
          </button>
        </form>

        {dbError ? (
          <div className="panel px-6 py-12 text-center">
            <h2 className="display text-4xl text-[var(--paper)]">Katalogen är inte tillgänglig just nu</h2>
            <p className="mt-2 text-[var(--muted)]">
              Databasen är inte ansluten. När sajten är konfigurerad dyker filmerna upp här.
            </p>
          </div>
        ) : films.length === 0 ? (
          <div className="panel border-dashed px-6 py-16 text-center">
            <h2 className="display text-4xl text-[var(--paper)]">
              {searching ? "Inga filmer matchade sökningen" : "Katalogen är tom än så länge"}
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-[var(--muted)]">
              {searching
                ? "Prova ett annat sökord eller välj en annan genre."
                : "Här kommer filmerna att synas när de har lagts till. Titta in igen snart."}
            </p>
            {searching ? (
              <Link href="/" className="mt-5 inline-block text-[var(--lime)] hover:underline">
                Visa alla filmer
              </Link>
            ) : null}
          </div>
        ) : searching ? (
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {films.map((film) => (
              <FilmCard key={film.id} film={film} />
            ))}
          </section>
        ) : (
          <>
            <FilmRow title="Nytt i katalogen" films={films} />
            {groupByGenre(films).map(([genreName, genreFilms]) => (
              <FilmRow key={genreName} title={genreName} films={genreFilms} />
            ))}
          </>
        )}
      </div>
    </main>
  );
}
