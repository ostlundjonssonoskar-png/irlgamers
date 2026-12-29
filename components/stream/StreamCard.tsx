"use client";

import Link from "next/link";
import { detailHref, type StreamTitle } from "@/lib/stream/catalog";
import { progressRatio, type WatchProgress } from "@/lib/stream/storage";
import { useStreamState } from "@/components/stream/StreamProvider";

type StreamCardProps = {
  title: StreamTitle;
  progress?: WatchProgress;
  href?: string;
  fill?: boolean;
};

export function StreamCard({ title, progress, href, fill = false }: StreamCardProps) {
  const { isFavorite, toggleFavorite } = useStreamState();
  const favorite = isFavorite(title.id);
  const ratio = progress ? progressRatio(progress) : 0;

  return (
    <article
      className={`relative ${fill ? "w-full" : "w-[11.5rem] shrink-0 sm:w-[14.5rem]"}`}
    >
      <Link
        href={href ?? detailHref(title)}
        className="relative block overflow-hidden rounded-2xl bg-zinc-900 shadow-[0_10px_30px_rgba(0,0,0,0.35)]"
      >
        {/* Demo artwork is original SVG served from /public. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={title.posterUrl}
          alt=""
          className="aspect-video w-full object-cover"
        />
        {ratio > 0 ? (
          <span className="absolute inset-x-0 bottom-0 h-1 bg-white/15">
            <span
              className="block h-full bg-[var(--lime)]"
              style={{ width: `${Math.round(ratio * 100)}%` }}
            />
          </span>
        ) : null}
      </Link>
      <button
        type="button"
        onClick={() => toggleFavorite(title.id)}
        aria-pressed={favorite}
        aria-label={
          favorite
            ? `Ta bort ${title.title} från favoriter`
            : `Lägg till ${title.title} i favoriter`
        }
        className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition hover:bg-black/75"
      >
        <StarIcon filled={favorite} />
      </button>
      <h3 className="mt-2 line-clamp-2 text-sm text-zinc-200">{title.title}</h3>
    </article>
  );
}

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill={filled ? "var(--lime)" : "none"}
      stroke={filled ? "var(--lime)" : "currentColor"}
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path d="M12 3.6 14.4 9l5.9.5-4.5 3.8 1.4 5.7L12 16.8 6.8 19l1.4-5.7L3.7 9.5 9.6 9 12 3.6Z" />
    </svg>
  );
}
