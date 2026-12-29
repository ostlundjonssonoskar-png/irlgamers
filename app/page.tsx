import Link from "next/link";
import { FilmCard } from "@/components/FilmCard";
import { GENRES } from "@/lib/constants";
import { hasDatabaseUrl } from "@/lib/db";
import { listFilms, listGenres } from "@/lib/films";

export const dynamic = "force-dynamic";

type HomeProps = {
  searchParams: Promise<{ q?: string; genre?: string }>;
};

export default async function HomePage({ searchParams }: HomeProps) {
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const genre = params.genre?.trim() ?? "";

  let films: Awaited<ReturnType<typeof listFilms>> = [];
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

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6">
      <section className="space-y-3">
        <p className="text-sm uppercase tracking-[0.2em] text-amber-300">IRLGamers</p>
        <h1 className="max-w-2xl text-3xl font-semibold tracking-tight text-white sm:text-5xl">
          Filmer att luta sig tillbaka till
        </h1>
        <p className="max-w-2xl text-zinc-400">
          Bläddra i katalogen, sök efter titlar och filtrera på genre. Logga in
          för att starta uppspelningen.
        </p>
      </section>

      <form className="grid gap-3 rounded-2xl border border-white/10 bg-[#12141c] p-4 sm:grid-cols-[1fr_12rem_auto]">
        <label className="block">
          <span className="sr-only">Sök filmer</span>
          <input
            name="q"
            defaultValue={q}
            placeholder="Sök efter titel eller beskrivning"
            className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-white outline-none focus:border-amber-300/60"
          />
        </label>
        <label className="block">
          <span className="sr-only">Genre</span>
          <select
            name="genre"
            defaultValue={genre}
            className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-white outline-none focus:border-amber-300/60"
          >
            <option value="">Alla genrer</option>
            {genres.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="rounded-xl bg-amber-400 px-4 py-2.5 font-semibold text-black hover:bg-amber-300"
        >
          Sök
        </button>
      </form>

      {dbError ? (
        <div className="rounded-2xl border border-white/10 bg-[#12141c] px-6 py-12 text-center">
          <h2 className="text-xl font-semibold text-white">Katalogen är inte tillgänglig just nu</h2>
          <p className="mt-2 text-zinc-400">
            Databasen är inte ansluten. När sajten är konfigurerad dyker filmerna upp här.
          </p>
        </div>
      ) : films.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-[#12141c] px-6 py-16 text-center">
          <h2 className="text-xl font-semibold text-white">
            {q || genre ? "Inga filmer matchade sökningen" : "Katalogen är tom än så länge"}
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-zinc-400">
            {q || genre
              ? "Prova ett annat sökord eller välj en annan genre."
              : "Här kommer filmerna att synas när de har lagts till. Titta in igen snart."}
          </p>
          {q || genre ? (
            <Link href="/" className="mt-5 inline-block text-amber-300 hover:underline">
              Visa alla filmer
            </Link>
          ) : null}
        </div>
      ) : (
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {films.map((film) => (
            <FilmCard key={film.id} film={film} />
          ))}
        </section>
      )}
    </main>
  );
}
