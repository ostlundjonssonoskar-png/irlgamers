import Link from "next/link";

export function BrandLockup() {
  return (
    <Link href="/" className="flex items-center gap-2">
      <img src="/irlgamers-logo.png" alt="" className="h-8 w-8 rounded-md object-cover" />
      <span className="text-base font-bold tracking-tight text-white sm:text-lg">IRLGamers</span>
    </Link>
  );
}
