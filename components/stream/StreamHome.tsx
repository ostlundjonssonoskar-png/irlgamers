"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { StreamCard } from "@/components/stream/StreamCard";
import { useStreamState } from "@/components/stream/StreamProvider";
import {
  STREAM_CATALOG,
  STREAM_GENRES,
  detailHref,
  filterCatalog,
  getFeaturedTitle,
  getStreamTitleById,
  watchHref,
  type StreamKind,
  type StreamTitle,
} from "@/lib/stream/catalog";

type StreamHomeProps = {
  q: string;
  kind: StreamKind | "";
  genre: string;
  view: string;
};

export function StreamHome({ q, kind, genre, view }: StreamHomeProps) {
  const featured = getFeaturedTitle();
  const { favorites, progress, ready } = useStreamState();
  const filtered = filterCatalog({ q, kind, genre });
  const searching = Boolean(q || kind || genre || view);

  const continueItems = progress
    .map((entry) => {
      const title = getStreamTitleById(entry.titleId);
      return title ? { title, entry } : null;
    })
    .filter((item): item is { title: StreamTitle; entry: (typeof progress)[number] } =>
      Boolean(item),
    );

  const favoriteItems = favorites
    .map((id) => getStreamTitleById(id))
    .filter((item): item is StreamTitle => Boolean(item));

  return (
    <main>
      {!searching ? <Hero title={featured} /> : null}

      <div className="space-y-8 px-4 pb-16 pt-6 sm:px-6">
        {view === "favoriter" ? (
          <TitleGrid
            heading="Favoriter"
            empty="Du har inga favoriter än. Tryck på stjärnan på ett kort för att spara en titel."
            titles={favoriteItems}
          />
        ) : null}

        {view === "fortsatt" ? (
          <ContinueRow items={continueItems} ready={ready} forceShow />
        ) : null}

        {!view ? (
          <>
            {q || kind || genre ? null : (
              <ContinueRow items={continueItems} ready={ready} />
            )}
            <FilterBar q={q} kind={kind} genre={genre} />
            {searching ? (
              <TitleGrid
                heading={q ? `Sökresultat för “${q}”` : "Filtrerat urval"}
                empty="Inga titlar matchade. Prova ett annat sökord eller en annan genre."
                titles={filtered}
              />
            ) : (
              <>
                <Row heading="Filmer" titles={STREAM_CATALOG.filter((item) => item.kind === "film")} />
                <Row heading="Serier" titles={STREAM_CATALOG.filter((item) => item.kind === "serie")} />
                {STREAM_GENRES.map((item) => (
                  <Row
                    key={item}
                    heading={item}
                    titles={STREAM_CATALOG.filter((entry) => entry.genre === item)}
                  />
                ))}
              </>
            )}
          </>
        ) : null}
      </div>
    </main>
  );
}

function Hero({ title }: { title: StreamTitle }) {
  return (
    <section className="relative min-h-[78vh] overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={title.heroUrl}
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#070707] via-[#070707]/45 to-black/20" />
      <div className="relative flex min-h-[78vh] flex-col justify-end px-4 pb-10 pt-24 sm:px-8">
        <p className="font-[family-name:var(--font-oswald)] text-sm font-medium uppercase tracking-[0.28em] text-[var(--lime)]">
          {title.genre}
        </p>
        <h1 className="mt-3 max-w-4xl font-[family-name:var(--font-oswald)] text-[clamp(1.7rem,8.2vw,6rem)] font-semibold uppercase leading-[0.88] tracking-wide text-white">
          {title.title}
        </h1>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Link
            href={watchHref(title)}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[var(--lime)] px-6 py-3.5 text-base font-semibold text-black hover:bg-[var(--lime-strong)]"
          >
            <PlayIcon />
            {title.kind === "serie" ? "Spela serien" : "Spela filmen"}
          </Link>
          <Link
            href={detailHref(title)}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/20 bg-black/35 px-6 py-3.5 text-base font-semibold text-white hover:bg-white/10"
          >
            <InfoIcon />
            Mer info
          </Link>
        </div>
      </div>
    </section>
  );
}

function ContinueRow({
  items,
  ready,
  forceShow = false,
}: {
  items: { title: StreamTitle; entry: { titleId: string; position: number; duration: number; updatedAt: number; episodeId?: string } }[];
  ready: boolean;
  forceShow?: boolean;
}) {
  if (!forceShow && !ready) {
    return null;
  }

  return (
    <section>
      <div className="mb-3 flex items-end justify-between gap-3">
        <h2 className="font-[family-name:var(--font-oswald)] text-3xl font-semibold uppercase tracking-wide">
          Fortsätt titta
        </h2>
        <p className="text-sm text-zinc-500">
          {items.length} {items.length === 1 ? "titel" : "titlar"}
        </p>
      </div>
      {!ready ? (
        <p className="text-sm text-zinc-500">Hämtar det du tittat på…</p>
      ) : items.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-white/15 px-4 py-8 text-zinc-400">
          Här sparas var du slutade, lokalt i webbläsaren. Spela en titel så dyker den upp här.
        </p>
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-2">
          {items.map(({ title, entry }) => (
            <StreamCard
              key={title.id}
              title={title}
              progress={entry}
              href={watchHref(title, entry.episodeId)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function FilterBar({
  q,
  kind,
  genre,
}: {
  q: string;
  kind: StreamKind | "";
  genre: string;
}) {
  const router = useRouter();

  function hrefFor(next: { kind?: string; genre?: string }) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    const nextKind = next.kind ?? kind;
    const nextGenre = next.genre ?? genre;
    if (nextKind) params.set("typ", nextKind);
    if (nextGenre) params.set("genre", nextGenre);
    const query = params.toString();
    return query ? `/film?${query}` : "/film";
  }

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <FilterChip active={!kind} onClick={() => router.push(hrefFor({ kind: "" }))}>
          Allt
        </FilterChip>
        <FilterChip
          active={kind === "film"}
          onClick={() => router.push(hrefFor({ kind: "film" }))}
        >
          Filmer
        </FilterChip>
        <FilterChip
          active={kind === "serie"}
          onClick={() => router.push(hrefFor({ kind: "serie" }))}
        >
          Serier
        </FilterChip>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        <FilterChip
          active={!genre}
          onClick={() => router.push(hrefFor({ genre: "" }))}
        >
          Alla genrer
        </FilterChip>
        {STREAM_GENRES.map((item) => (
          <FilterChip
            key={item}
            active={genre === item}
            onClick={() => router.push(hrefFor({ genre: item }))}
          >
            {item}
          </FilterChip>
        ))}
      </div>
    </section>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm transition ${
        active
          ? "bg-[var(--lime)] font-semibold text-black"
          : "border border-white/15 text-zinc-200 hover:bg-white/5"
      }`}
    >
      {children}
    </button>
  );
}

function Row({ heading, titles }: { heading: string; titles: StreamTitle[] }) {
  if (titles.length === 0) {
    return null;
  }
  return (
    <section>
      <h2 className="mb-3 font-[family-name:var(--font-oswald)] text-3xl font-semibold uppercase tracking-wide">
        {heading}
      </h2>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {titles.map((title) => (
          <StreamCard key={title.id} title={title} />
        ))}
      </div>
    </section>
  );
}

function TitleGrid({
  heading,
  empty,
  titles,
}: {
  heading: string;
  empty: string;
  titles: StreamTitle[];
}) {
  return (
    <section>
      <h2 className="mb-4 font-[family-name:var(--font-oswald)] text-3xl font-semibold uppercase tracking-wide">
        {heading}
      </h2>
      {titles.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-white/15 px-4 py-8 text-zinc-400">
          {empty}
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {titles.map((title) => (
            <StreamCard key={title.id} title={title} fill />
          ))}
        </div>
      )}
    </section>
  );
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
      <path d="M8 6.5v11l9-5.5-9-5.5Z" />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8.25" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 11v5" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="8" r="1" fill="currentColor" />
    </svg>
  );
}
