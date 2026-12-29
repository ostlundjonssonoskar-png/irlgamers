import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <h1 className="text-3xl font-semibold text-white">Sidan finns inte</h1>
      <p className="mt-2 text-zinc-400">Filmen eller sidan kunde inte hittas.</p>
      <Link href="/" className="mt-6 text-amber-300 hover:underline">
        Till startsidan
      </Link>
    </main>
  );
}
