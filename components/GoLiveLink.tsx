"use client";

import Link from "next/link";
import type { MouseEvent, ReactNode } from "react";

type GoLiveLinkProps = {
  href: string;
  className?: string;
  children: ReactNode;
};

type AppBridge = {
  goLive?: () => void;
};

export function GoLiveLink({ href, className, children }: GoLiveLinkProps) {
  function onClick(event: MouseEvent<HTMLAnchorElement>) {
    const bridge = (window as Window & { IRLGamersApp?: AppBridge }).IRLGamersApp;
    if (bridge?.goLive) {
      event.preventDefault();
      bridge.goLive();
    }
  }

  return (
    <Link href={href} className={className} onClick={onClick}>
      {children}
    </Link>
  );
}
