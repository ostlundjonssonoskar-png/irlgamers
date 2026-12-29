import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <p className="eyebrow">IRLGamers</p>
      <h1 className="display mt-4 text-5xl text-[var(--paper)]">Sidan finns inte</h1>
      <p className="mt-2 text-[var(--muted)]">Filmen eller sidan kunde inte hittas.</p>
      <Link href="/" className="btn-primary mt-6">
        Till startsidan
      </Link>
    </main>
  );
}
