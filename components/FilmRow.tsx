import { FilmCard } from "@/components/FilmCard";
import type { Film } from "@/lib/films";

export function FilmRow({ title, films }: { title: string; films: Film[] }) {
  if (films.length === 0) {
    return null;
  }

  return (
    <section className="space-y-3">
      <h2 className="display text-3xl text-[var(--paper)]">{title}</h2>
      <div className="poster-row">
        {films.map((film) => (
          <FilmCard key={film.id} film={film} />
        ))}
      </div>
    </section>
  );
}
