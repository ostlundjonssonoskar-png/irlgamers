import Link from "next/link";
import type { Film } from "@/lib/films";

export function FilmCard({ film }: { film: Film }) {
  return (
    <Link
      href={`/film/${film.id}`}
      className="group overflow-hidden rounded-2xl border border-white/10 bg-[#12141c] shadow-lg transition hover:-translate-y-0.5 hover:border-amber-300/40"
    >
      <div className="relative aspect-[2/3] overflow-hidden bg-zinc-900">
        {/* Posters come from admin-provided URLs, so a plain img is used. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={film.posterUrl}
          alt={`Affisch för ${film.title}`}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3">
          <p className="text-xs uppercase tracking-wide text-amber-200">{film.genre}</p>
        </div>
      </div>
      <div className="space-y-1 p-3">
        <h2 className="line-clamp-2 text-sm font-semibold text-white sm:text-base">
          {film.title}
        </h2>
        <p className="text-xs text-zinc-400">{film.year}</p>
      </div>
    </Link>
  );
}
