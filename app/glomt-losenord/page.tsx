import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requestPasswordResetAction } from "@/app/actions/auth";
import { ForgotPasswordForm } from "@/components/ForgotPasswordForm";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Glömt lösenord",
};

export default async function ForgotPasswordPage() {
  const user = await getSessionUser();
  if (user) {
    redirect("/profil");
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
      <div className="panel p-6 sm:p-8">
        <p className="eyebrow">IRLGamers-konto</p>
        <h1 className="display mt-4 text-5xl text-[var(--paper)]">Glömt lösenord</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Ange e-postadressen till ditt konto. Om adressen finns hos oss skickar
          vi ett mejl med en länk där du kan välja ett nytt lösenord.
        </p>
        <div className="mt-6">
          <ForgotPasswordForm action={requestPasswordResetAction} />
        </div>
        <p className="mt-5 text-sm text-[var(--muted)]">
          Kom du ihåg lösenordet?{" "}
          <Link href="/logga-in" className="text-[var(--lime)] hover:underline">
            Logga in
          </Link>
        </p>
      </div>
    </main>
  );
}
