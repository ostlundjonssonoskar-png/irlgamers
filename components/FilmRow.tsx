import { FilmCard } from "@/components/FilmCard";
import type { Film } from "@/lib/films";

export function FilmRow({
  title,
  films,
  favoriteIds,
}: {
  title: string;
  films: Film[];
  favoriteIds: Set<string>;
}) {
  if (films.length === 0) {
    return null;
  }

  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between gap-3 px-4 sm:px-0">
        <h2 className="display text-[28px] leading-none text-[var(--paper)] sm:text-4xl">
          {title}
        </h2>
        <p className="text-sm text-[var(--muted)]">
          {films.length} {films.length === 1 ? "titel" : "titlar"}
        </p>
      </div>
      <div className="poster-row px-4 sm:px-0">
        {films.map((film) => (
          <FilmCard
            key={film.id}
            film={film}
            favorite={favoriteIds.has(film.id)}
          />
        ))}
      </div>
    </section>
  );
}
