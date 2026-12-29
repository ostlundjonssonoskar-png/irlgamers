"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { StreamProvider } from "@/components/stream/StreamProvider";

type StreamShellProps = {
  children: React.ReactNode;
  initialQuery?: string;
};

export function StreamShell({ children, initialQuery = "" }: StreamShellProps) {
  return (
    <StreamProvider>
      <div className="stream-root min-h-dvh bg-[#070707] text-white">
        <StreamHeader initialQuery={initialQuery} />
        {children}
      </div>
    </StreamProvider>
  );
}

function StreamHeader({ initialQuery }: { initialQuery: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(initialQuery);

  function onSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = query.trim();
    router.push(next ? `/film?q=${encodeURIComponent(next)}` : "/film");
    setOpen(false);
  }

  return (
    <header className="sticky top-0 z-50 bg-[#070707]/90 backdrop-blur-md">
      <div className="flex items-center gap-3 px-3 py-3 sm:px-5">
        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/5"
          aria-expanded={open}
          aria-controls="stream-menu"
          aria-label={open ? "Stäng menyn" : "Öppna menyn"}
          onClick={() => setOpen((value) => !value)}
        >
          <span className="flex flex-col gap-1.5">
            <span className="block h-0.5 w-5 bg-white" />
            <span className="block h-0.5 w-5 bg-white" />
            <span className="block h-0.5 w-5 bg-white" />
          </span>
        </button>
        <Link
          href="/film"
          className="shrink-0 font-[family-name:var(--font-oswald)] text-xl font-semibold uppercase leading-none tracking-wide sm:text-[1.7rem]"
        >
          IRL<span className="text-[var(--lime)]">Gamers</span>
        </Link>
        <form onSubmit={onSearch} className="ml-auto min-w-0 flex-1 sm:max-w-xs">
          <label className="relative block">
            <span className="sr-only">Sök filmer och serier</span>
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400">
              <SearchIcon />
            </span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Sök filmer och serier"
              className="w-full rounded-full border border-white/15 bg-black/40 py-2 pl-9 pr-3 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-[var(--lime)]/70 max-sm:placeholder:text-transparent"
            />
            {query ? null : (
              <span className="pointer-events-none absolute left-9 top-1/2 -translate-y-1/2 text-sm text-zinc-500 sm:hidden">
                Sök
              </span>
            )}
          </label>
        </form>
      </div>
      {open ? (
        <nav
          id="stream-menu"
          className="border-t border-white/10 bg-[#0c0c0c] px-4 py-3"
        >
          <ul className="mx-auto flex max-w-5xl flex-col gap-1 text-sm">
            <MenuLink href="/film" onClick={() => setOpen(false)}>
              Startsida
            </MenuLink>
            <MenuLink href="/film?typ=film" onClick={() => setOpen(false)}>
              Filmer
            </MenuLink>
            <MenuLink href="/film?typ=serie" onClick={() => setOpen(false)}>
              Serier
            </MenuLink>
            <MenuLink href="/film?vy=favoriter" onClick={() => setOpen(false)}>
              Favoriter
            </MenuLink>
            <MenuLink href="/film?vy=fortsatt" onClick={() => setOpen(false)}>
              Fortsätt titta
            </MenuLink>
            <MenuLink href="/" onClick={() => setOpen(false)}>
              Till IRLGamers katalog
            </MenuLink>
          </ul>
        </nav>
      ) : null}
    </header>
  );
}

function MenuLink({
  href,
  onClick,
  children,
}: {
  href: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <li>
      <Link
        href={href}
        onClick={onClick}
        className="block rounded-xl px-3 py-2.5 text-zinc-200 hover:bg-white/5 hover:text-white"
      >
        {children}
      </Link>
    </li>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M16 16.5 20 20.5" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}
