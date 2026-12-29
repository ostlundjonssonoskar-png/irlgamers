"use client";

import Link from "next/link";
import { useState } from "react";
import { LogoutButton } from "@/components/LogoutButton";

type MobileMenuProps = {
  signedIn: boolean;
  isAdmin?: boolean;
};

export function MobileMenu({ signedIn, isAdmin = false }: MobileMenuProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-label={open ? "Stäng meny" : "Öppna meny"}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--paper)]"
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
            <Link href="/film" onClick={() => setOpen(false)}>
              Film
            </Link>
            <Link href="/prenumeration" onClick={() => setOpen(false)}>
              Prenumeration
            </Link>
            {signedIn ? (
              <>
                <Link href="/profil" onClick={() => setOpen(false)}>
                  Profil
                </Link>
                {isAdmin ? (
                  <Link href="/admin" onClick={() => setOpen(false)}>
                    Admin
                  </Link>
                ) : null}
                <LogoutButton />
              </>
            ) : (
              <>
                <Link href="/logga-in" onClick={() => setOpen(false)}>
                  Logga in
                </Link>
                <Link href="/skapa-konto" onClick={() => setOpen(false)}>
                  Skapa konto
                </Link>
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
