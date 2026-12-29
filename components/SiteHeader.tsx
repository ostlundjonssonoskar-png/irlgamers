import Link from "next/link";
import { LogoutButton } from "@/components/LogoutButton";
import { getSessionUser } from "@/lib/auth";
import { SITE_NAME } from "@/lib/constants";

export async function SiteHeader() {
  const user = await getSessionUser();

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[rgba(13,15,12,0.8)] backdrop-blur-xl">
      <div className="mx-auto flex min-h-[72px] w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
        <Link href="/" className="display text-[34px] leading-none tracking-[1.5px] text-[var(--paper)]">
          {SITE_NAME}
        </Link>
        <nav className="flex flex-wrap items-center justify-end gap-2">
          <Link
            href="/prenumeration"
            className="rounded-full px-3 py-1.5 text-sm text-[var(--soft)] transition hover:bg-white/5 hover:text-[var(--paper)]"
          >
            Prenumeration
          </Link>
          {user ? (
            <>
              <Link
                href="/profil"
                className="rounded-full px-3 py-1.5 text-sm text-[var(--soft)] transition hover:bg-white/5 hover:text-[var(--paper)]"
              >
                Profil
              </Link>
              {user.isAdmin ? (
                <Link
                  href="/admin"
                  className="rounded-full px-3 py-1.5 text-sm text-[var(--lime)] transition hover:bg-[var(--lime-soft)]"
                >
                  Admin
                </Link>
              ) : null}
              <LogoutButton />
            </>
          ) : (
            <>
              <Link
                href="/logga-in"
                className="rounded-full px-3 py-1.5 text-sm text-[var(--soft)] transition hover:bg-white/5 hover:text-[var(--paper)]"
              >
                Logga in
              </Link>
              <Link href="/skapa-konto" className="btn-primary min-h-10 px-4 text-sm">
                Skapa konto
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
