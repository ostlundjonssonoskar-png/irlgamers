"use client";

import Link from "next/link";
import { useState } from "react";
import { LogoutButton } from "@/components/LogoutButton";

type MobileMenuProps = {
  isAdmin: boolean;
};

export function MobileMenu({ isAdmin }: MobileMenuProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-label="Öppna meny"
        onClick={() => setOpen((value) => !value)}
        className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--paper)]"
      >
        <span className="flex flex-col gap-1.5">
          <span className="block h-0.5 w-5 bg-current" />
          <span className="block h-0.5 w-5 bg-current" />
          <span className="block h-0.5 w-5 bg-current" />
        </span>
      </button>
      {open ? (
        <div className="absolute inset-x-0 top-full border-b border-[var(--line)] bg-[rgba(13,15,12,0.96)] px-4 py-4">
          <div className="flex flex-col gap-3 text-sm text-[var(--soft)]">
            <Link href="/" onClick={() => setOpen(false)}>
              Hem
            </Link>
            <Link href="/prenumeration" onClick={() => setOpen(false)}>
              Prenumeration
            </Link>
            <Link href="/profil" onClick={() => setOpen(false)}>
              Profil
            </Link>
            {isAdmin ? (
              <Link href="/admin" onClick={() => setOpen(false)}>
                Admin
              </Link>
            ) : null}
            <LogoutButton />
          </div>
        </div>
      ) : null}
    </div>
  );
}
