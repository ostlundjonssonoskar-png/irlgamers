"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GoLiveLink } from "@/components/GoLiveLink";

type MobileTabBarProps = {
  signedIn: boolean;
};

const tabs = [
  { href: "/", label: "Live" },
  { href: "/kategorier", label: "Kategorier" },
  { href: "/foljer", label: "Följer" },
] as const;

export function MobileTabBar({ signedIn }: MobileTabBarProps) {
  const pathname = usePathname();

  return (
    <nav className="mobile-tab-bar fixed inset-x-0 bottom-0 z-40 border-t border-[#1c2c56] bg-[#0b1328] lg:hidden">
      <div className="grid h-16 grid-cols-4">
        {tabs.map((tab) => {
          const active = tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex items-center justify-center text-sm font-semibold ${
                active ? "text-white" : "text-[#8ea2cc]"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
        <GoLiveLink
          href={signedIn ? "/studio" : "/logga-in?next=/studio"}
          className="flex items-center justify-center text-sm font-semibold text-[#2f7bff]"
        >
          Gå live
        </GoLiveLink>
      </div>
    </nav>
  );
}
