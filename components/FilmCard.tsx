import Link from "next/link";
import type { Film } from "@/lib/films";

export function FilmCard({ film }: { film: Film }) {
  return (
    <Link
      href={`/film/${film.id}`}
      className="group overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--panel)] transition hover:-translate-y-0.5 hover:border-[rgba(215,243,106,0.45)]"
    >
      <div className="relative aspect-[2/3] overflow-hidden bg-[var(--panel-2)]">
        {/* Posters come from admin-provided URLs, so a plain img is used. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={film.posterUrl}
          alt={`Affisch för ${film.title}`}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
        />
      </div>
      <div className="space-y-1 p-3">
        <h2 className="line-clamp-2 text-sm font-semibold text-[var(--paper)]">
          {film.title}
        </h2>
        <p className="text-xs text-[var(--muted)]">
          {film.genre} · {film.year}
        </p>
      </div>
    </Link>
  );
}
