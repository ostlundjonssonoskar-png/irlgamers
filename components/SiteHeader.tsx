import Link from "next/link";
import { LogoutButton } from "@/components/LogoutButton";
import { MobileMenu } from "@/components/MobileMenu";
import { getSessionUser } from "@/lib/auth";
import { SITE_NAME } from "@/lib/constants";

export async function SiteHeader() {
  const user = await getSessionUser();

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[rgba(13,15,12,0.88)] backdrop-blur-xl">
      <div className="relative mx-auto flex min-h-[64px] w-full max-w-6xl items-center gap-3 px-3 py-2 sm:px-8">
        {user ? <MobileMenu isAdmin={user.isAdmin} /> : null}
        <Link
          href="/"
          className="display shrink-0 text-[30px] leading-none tracking-[1.5px] text-[var(--paper)] sm:text-[34px]"
        >
          {SITE_NAME}
        </Link>
        {user ? (
          <form className="ml-auto min-w-0 flex-1 md:max-w-xs" action="/">
            <label className="sr-only" htmlFor="header-search">
              Sök filmer
            </label>
            <input
              id="header-search"
              name="q"
              placeholder="Sök filmer"
              className="h-10 w-full rounded-full border border-[var(--line-strong)] bg-[rgba(241,239,230,0.06)] px-4 text-sm text-[var(--paper)] outline-none placeholder:text-[var(--muted)]"
            />
          </form>
        ) : (
          <nav className="ml-auto flex items-center gap-2">
            <Link
              href="/prenumeration"
              className="rounded-full px-3 py-1.5 text-sm text-[var(--soft)]"
            >
              Prenumeration
            </Link>
            <Link
              href="/logga-in"
              className="rounded-full px-3 py-1.5 text-sm text-[var(--soft)]"
            >
              Logga in
            </Link>
            <Link href="/skapa-konto" className="btn-primary min-h-10 px-4 text-sm">
              Skapa konto
            </Link>
          </nav>
        )}
        {user ? (
          <nav className="hidden items-center gap-2 md:flex">
            <Link
              href="/prenumeration"
              className="rounded-full px-3 py-1.5 text-sm text-[var(--soft)]"
            >
              Prenumeration
            </Link>
            <Link
              href="/profil"
              className="rounded-full px-3 py-1.5 text-sm text-[var(--soft)]"
            >
              Profil
            </Link>
            {user.isAdmin ? (
              <Link
                href="/admin"
                className="rounded-full px-3 py-1.5 text-sm text-[var(--lime)]"
              >
                Admin
              </Link>
            ) : null}
            <LogoutButton />
          </nav>
        ) : null}
      </div>
    </header>
  );
}
