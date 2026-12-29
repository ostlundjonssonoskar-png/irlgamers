"use client";

import { usePathname } from "next/navigation";

type SiteChromeProps = {
  header: React.ReactNode;
  footer: React.ReactNode;
  children: React.ReactNode;
};

function isStreamExperience(pathname: string): boolean {
  return pathname === "/film" || pathname.startsWith("/film/titel");
}

export function SiteChrome({ header, footer, children }: SiteChromeProps) {
  const pathname = usePathname();

  if (isStreamExperience(pathname)) {
    return <>{children}</>;
  }

  return (
    <>
      {header}
      <div className="flex flex-1 flex-col">{children}</div>
      {footer}
    </>
  );
}
