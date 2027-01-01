import Link from "next/link";
import { BrandLockup } from "@/components/BrandLockup";
import { SiteFooter } from "@/components/SiteFooter";
import { LogoutButton } from "@/components/LogoutButton";
import { GoLiveLink } from "@/components/GoLiveLink";
import { MobileSidebar } from "@/components/MobileSidebar";
import { MobileTabBar } from "@/components/MobileTabBar";
import { getSessionUser } from "@/lib/auth";
import { SidebarChannels } from "@/components/SidebarChannels";
import { getBuyersWallet } from "@/lib/buyers";
import { ensureChannelForUser, listFollowedChannels, listLiveChannels } from "@/lib/channels";
import { hasDatabaseUrl } from "@/lib/db";

export async function SiteShell({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  const dbReady = hasDatabaseUrl();
  const [ownChannel, wallet, live, following] = await Promise.all([
    user && dbReady ? ensureChannelForUser(user.id).catch(() => null) : Promise.resolve(null),
    user && dbReady ? getBuyersWallet(user.id).catch(() => null) : Promise.resolve(null),
    dbReady ? listLiveChannels().catch(() => []) : Promise.resolve([]),
    user && dbReady ? listFollowedChannels(user.id).catch(() => []) : Promise.resolve([]),
  ]);

  const sidebar = (
    <div className="flex h-full flex-col gap-6 overflow-y-auto px-3 py-4">
      <nav>
        <Link href="/" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-200 hover:bg-blue-500/10">
          Utforska
        </Link>
        <Link href="/kategorier" className="mt-1 flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-blue-500/10">
          Kategorier
        </Link>
        <Link href="/ps5" className="mt-1 flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-blue-500/10">
          Streama från PS5
        </Link>
        {user ? (
          <Link href="/foljer" className="mt-1 flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-blue-500/10">
            Följer
          </Link>
        ) : null}
        {ownChannel ? (
          <Link href={`/kanal/${ownChannel.slug}`} className="mt-1 flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-blue-500/10">
            Min kanal
          </Link>
        ) : null}
        <GoLiveLink
          href={user ? "/studio" : "/logga-in?next=/studio"}
          className="mt-1 flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-blue-500/10"
        >
          Gå live
        </GoLiveLink>
      </nav>
      <SidebarChannels
        signedIn={Boolean(user)}
        following={following.map((channel) => ({
          slug: channel.slug,
          displayName: channel.displayName,
          live: channel.live,
          viewers: channel.viewers,
          categoryName: channel.categoryName,
          avatarUrl: channel.avatarUrl,
        }))}
        live={live.map((channel) => ({
          slug: channel.slug,
          displayName: channel.displayName,
          live: channel.live,
          viewers: channel.viewers,
          categoryName: channel.categoryName,
          avatarUrl: channel.avatarUrl,
        }))}
      />
      <div className="mt-auto space-y-2 px-3 pb-4 text-xs text-[#8ea2cc]">
        <Link href="/installera" className="block hover:text-white">Installera appen</Link>
        <Link href="/tv" className="block hover:text-white">Android TV</Link>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#060b18] text-[#e7eeff]">
      <header className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b border-[#1c2c56] bg-[#0b1328] px-3 sm:gap-3 sm:px-3.5">
        <MobileSidebar>{sidebar}</MobileSidebar>
        <BrandLockup />
        <nav className="ml-4 hidden items-center gap-1 text-sm md:flex">
          <Link href="/" className="rounded-lg px-3 py-1.5 font-medium text-white hover:bg-blue-500/10">
            Utforska
          </Link>
          <Link href="/ps5" className="rounded-lg px-3 py-1.5 font-medium text-slate-400 hover:bg-blue-500/10">
            PS5
          </Link>
          <GoLiveLink
            href={user ? "/studio" : "/logga-in?next=/studio"}
            className="rounded-lg px-3 py-1.5 font-medium text-slate-400 hover:bg-blue-500/10"
          >
            Gå live
          </GoLiveLink>
          {user?.isAdmin ? (
            <Link href="/admin" className="rounded-lg px-3 py-1.5 font-medium text-slate-400 hover:bg-blue-500/10">
              Admin
            </Link>
          ) : null}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <>
              <Link href="/buyers" className="rounded-lg px-2 py-1.5 text-xs font-semibold text-[#8eb6ff] hover:bg-blue-500/10 sm:px-3 sm:text-sm">
                {wallet?.balance ?? 0} Buyers
              </Link>
              <Link href="/min-kanal" className="hidden rounded-lg px-3 py-1.5 text-sm text-slate-300 hover:bg-blue-500/10 sm:inline">
                Min kanal
              </Link>
              <Link href="/studio" className="hidden rounded-lg px-3 py-1.5 text-sm text-slate-300 hover:bg-blue-500/10 md:inline">
                Översikt
              </Link>
              <Link href="/profil" className="hidden rounded-lg px-3 py-1.5 text-sm text-slate-300 hover:bg-blue-500/10 sm:inline">
                Profil
              </Link>
              <LogoutButton />
            </>
          ) : (
            <>
              <Link href="/logga-in" className="inline-flex h-9 items-center whitespace-nowrap rounded-[7px] border border-[#2a3f75] bg-[#142347] px-2.5 text-xs font-semibold text-[#e7eeff] sm:px-3.5 sm:text-sm">
                Logga in
              </Link>
              <Link href="/skapa-konto" className="inline-flex h-9 items-center whitespace-nowrap rounded-[7px] bg-[#2f7bff] px-2.5 text-xs font-semibold text-white sm:px-3.5 sm:text-sm">
                Skapa konto
              </Link>
            </>
          )}
        </div>
      </header>
      <div className="flex flex-1">
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-60 shrink-0 border-r border-[#1c2c56] bg-[#0b1328] lg:block">
          {sidebar}
        </aside>
        <div className="flex min-w-0 flex-1 flex-col pb-16 lg:pb-0">
          <div className="flex-1">{children}</div>
          <SiteFooter />
        </div>
      </div>
      <MobileTabBar signedIn={Boolean(user)} />
    </div>
  );
}
