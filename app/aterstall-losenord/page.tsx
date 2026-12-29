import type { Metadata } from "next";
import Link from "next/link";
import { resetPasswordAction } from "@/app/actions/auth";
import { ResetPasswordForm } from "@/components/ResetPasswordForm";
import { hasDatabaseUrl } from "@/lib/db";
import { findValidPasswordReset } from "@/lib/password-reset";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Nytt lösenord",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

type ResetPasswordPageProps = {
  searchParams: Promise<{ token?: string }>;
};

export default async function ResetPasswordPage({
  searchParams,
}: ResetPasswordPageProps) {
  const params = await searchParams;
  const token = params.token?.trim() ?? "";
  const reset =
    token && hasDatabaseUrl() ? await findValidPasswordReset(token) : null;

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
      <div className="panel p-6 sm:p-8">
        <p className="eyebrow">IRLGamers-konto</p>
        <h1 className="display mt-4 text-5xl text-[var(--paper)]">Nytt lösenord</h1>
        {reset ? (
          <>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Skriv in ett nytt lösenord två gånger och spara det. Efteråt kan du
              logga in med det nya lösenordet.
            </p>
            <div className="mt-6">
              <ResetPasswordForm
                action={resetPasswordAction}
                token={token}
                email={reset.email}
              />
            </div>
          </>
        ) : (
          <>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Länken är ogiltig eller har gått ut. Begär en ny länk för att välja
              ett nytt lösenord.
            </p>
            <Link href="/glomt-losenord" className="btn-primary mt-6">
              Begär ny länk
            </Link>
          </>
        )}
      </div>
    </main>
  );
}
