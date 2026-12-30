"use client";

import { useState } from "react";

export function MobileSidebar({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        className="rounded-lg p-2 text-slate-300 hover:bg-blue-500/10"
        aria-label="Öppna meny"
        onClick={() => setOpen(true)}
      >
        <span className="flex flex-col gap-1">
          <span className="block h-0.5 w-4 bg-current" />
          <span className="block h-0.5 w-4 bg-current" />
          <span className="block h-0.5 w-4 bg-current" />
        </span>
      </button>
      {open ? (
        <div className="fixed inset-0 z-50">
          <button type="button" className="absolute inset-0 bg-black/60" aria-label="Stäng meny" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 border-r border-[#1c2c56] bg-[#0b1328]">
            <div className="flex h-14 items-center justify-between border-b border-[#1c2c56] px-4">
              <span className="font-semibold text-white">irlgamers.se</span>
              <button type="button" className="p-2 text-slate-300" onClick={() => setOpen(false)}>
                Stäng
              </button>
            </div>
            <div className="h-[calc(100%-3.5rem)]" onClick={() => setOpen(false)}>
              {children}
            </div>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
