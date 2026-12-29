import Link from "next/link";
import { FavoriteButton } from "@/components/FavoriteButton";
import type { Film } from "@/lib/films";

export function FilmCard({
  film,
  favorite = false,
}: {
  film: Film;
  favorite?: boolean;
}) {
  return (
    <Link
      href={`/film/${film.id}`}
      className="group relative block overflow-hidden rounded-2xl bg-[var(--panel)]"
    >
      <div className="relative aspect-[2/3] overflow-hidden rounded-2xl bg-[var(--panel-2)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={film.posterUrl}
          alt={`Affisch för ${film.title}`}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
        />
        <FavoriteButton filmId={film.id} initialFavorite={favorite} />
      </div>
    </Link>
  );
}
