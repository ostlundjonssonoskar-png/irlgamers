import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-[#1c2c56] bg-[#0b1328]">
      <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:items-start lg:justify-between lg:px-8">
        <div>
          <p className="text-sm font-bold text-white">irlgamers.se</p>
          <p className="mt-2 max-w-sm text-sm leading-6 text-[#8ea2cc]">
            Titta på livesändningar, följ kanaler och sänd själv. Att titta är gratis.
          </p>
        </div>
        <nav className="grid grid-cols-2 gap-x-10 gap-y-2 text-sm text-[#8ea2cc] sm:grid-cols-3">
          <Link href="/" className="hover:text-white">Utforska</Link>
          <Link href="/kategorier" className="hover:text-white">Kategorier</Link>
          <Link href="/ps5" className="hover:text-white">Streama från PS5</Link>
          <Link href="/installera" className="hover:text-white">Installera appen</Link>
          <Link href="/tv" className="hover:text-white">Android TV</Link>
          <Link href="/studio" className="hover:text-white">Gå live</Link>
          <Link href="/buyers" className="hover:text-white">Buyers</Link>
        </nav>
      </div>
    </footer>
  );
}
