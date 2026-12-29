import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Lösenordet är sparat",
  robots: { index: false, follow: false },
};

export default function PasswordResetDonePage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
      <div className="panel p-6 sm:p-8">
        <p className="eyebrow">IRLGamers-konto</p>
        <h1 className="display mt-4 text-5xl text-[var(--paper)]">Lösenordet är sparat</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Ditt nya lösenord är sparat. Du kan nu logga in med det. Webbläsaren
          eller lösenordshanteraren kan också erbjuda sig att spara det.
        </p>
        <Link href="/logga-in" className="btn-primary mt-6">
          Logga in
        </Link>
      </div>
    </main>
  );
}
