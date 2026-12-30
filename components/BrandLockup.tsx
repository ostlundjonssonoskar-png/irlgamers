import Link from "next/link";

export function BrandLockup() {
  return (
    <Link href="/" className="flex min-w-0 items-center gap-2">
      <img src="/irlgamers-logo.png" alt="" className="h-8 w-8 shrink-0 rounded-md" />
      <span className="truncate text-sm font-bold tracking-tight text-white sm:text-lg">irlgamers.se</span>
    </Link>
  );
}
