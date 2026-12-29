import Link from "next/link";
import { LogoutButton } from "@/components/LogoutButton";
import { MobileMenu } from "@/components/MobileMenu";
import { getSessionUser } from "@/lib/auth";
import { SITE_NAME } from "@/lib/constants";

export async function SiteHeader() {
  const user = await getSessionUser();

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[rgba(13,15,12,0.88)] backdrop-blur-xl">
      <div className="relative mx-auto flex h-16 w-full max-w-6xl flex-nowrap items-center gap-2 px-3 sm:gap-3 sm:px-8">
        <MobileMenu signedIn={Boolean(user)} isAdmin={Boolean(user?.isAdmin)} />
        <Link
          href="/"
          className="display shrink-0 whitespace-nowrap text-[26px] leading-none tracking-[1.2px] text-[var(--paper)] sm:text-[34px]"
        >
          {SITE_NAME}
        </Link>
        <form className="ml-auto min-w-0 flex-1 md:max-w-xs" action="/">
          <label className="sr-only" htmlFor="header-search">
            Sök kanaler
          </label>
          <input
            id="header-search"
            name="q"
            placeholder="Sök kanaler"
            className="h-10 w-full min-w-0 rounded-full border border-[var(--line-strong)] bg-[rgba(241,239,230,0.06)] px-3 text-sm text-[var(--paper)] outline-none placeholder:text-[var(--muted)] sm:px-4"
          />
        </form>
        {user ? (
          <nav className="hidden items-center gap-2 md:flex">
            <Link href="/kategorier" className="whitespace-nowrap rounded-full px-3 py-1.5 text-sm text-[var(--soft)]">
              Kategorier
            </Link>
            <Link href="/foljer" className="whitespace-nowrap rounded-full px-3 py-1.5 text-sm text-[var(--soft)]">
              Följer
            </Link>
            <Link href="/studio" className="whitespace-nowrap rounded-full px-3 py-1.5 text-sm text-[var(--lime)]">
              Gå live
            </Link>
            <Link href="/profil" className="whitespace-nowrap rounded-full px-3 py-1.5 text-sm text-[var(--soft)]">
              Profil
            </Link>
            {user.isAdmin ? (
              <Link href="/admin" className="whitespace-nowrap rounded-full px-3 py-1.5 text-sm text-[var(--lime)]">
                Admin
              </Link>
            ) : null}
            <LogoutButton />
          </nav>
        ) : (
          <nav className="hidden items-center gap-2 md:flex">
            <Link href="/kategorier" className="whitespace-nowrap rounded-full px-3 py-1.5 text-sm text-[var(--soft)]">
              Kategorier
            </Link>
            <Link href="/logga-in" className="whitespace-nowrap rounded-full px-3 py-1.5 text-sm text-[var(--soft)]">
              Logga in
            </Link>
            <Link href="/skapa-konto" className="btn-primary min-h-10 whitespace-nowrap px-3 text-sm sm:px-4">
              Skapa konto
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}
