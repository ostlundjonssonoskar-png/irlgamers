import Link from "next/link";
import { LogoutButton } from "@/components/LogoutButton";
import { getSessionUser } from "@/lib/auth";
import { SITE_NAME } from "@/lib/constants";

export async function SiteHeader() {
  const user = await getSessionUser();

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#07080c]/85 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400 text-sm font-black text-black">
            ▶
          </span>
          <span className="text-lg font-semibold tracking-tight text-white">
            {SITE_NAME}
          </span>
        </Link>
        <nav className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
          <Link
            href="/prenumeration"
            className="rounded-full px-3 py-1.5 text-sm text-zinc-200 transition hover:bg-white/5"
          >
            Prenumeration
          </Link>
          {user?.isAdmin ? (
            <Link
              href="/admin"
              className="rounded-full px-3 py-1.5 text-sm text-amber-200 transition hover:bg-white/5"
            >
              Admin
            </Link>
          ) : null}
          {user ? (
            <>
              <span className="hidden max-w-[12rem] truncate text-sm text-zinc-400 sm:inline">
                {user.email}
              </span>
              <LogoutButton />
            </>
          ) : (
            <>
              <Link
                href="/logga-in"
                className="rounded-full px-3 py-1.5 text-sm text-zinc-200 transition hover:bg-white/5"
              >
                Logga in
              </Link>
              <Link
                href="/skapa-konto"
                className="rounded-full bg-amber-400 px-3 py-1.5 text-sm font-semibold text-black transition hover:bg-amber-300"
              >
                Skapa konto
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
