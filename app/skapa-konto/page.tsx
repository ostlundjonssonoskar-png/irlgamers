import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { signupAction } from "@/app/actions/auth";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function SignupPage() {
  const user = await getSessionUser();
  if (user) {
    redirect("/");
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
      <div className="panel p-6 sm:p-8">
        <p className="eyebrow">Välkommen till IRLGamers</p>
        <h1 className="display mt-4 text-5xl text-[var(--paper)]">Skapa konto</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Skapa ett konto för att chatta, följa kanaler och sända live. Att titta är gratis.
        </p>
        <div className="mt-6">
          <AuthForm
            action={signupAction}
            submitLabel="Skapa konto"
            includeConfirm
          />
        </div>
        <p className="mt-5 text-sm text-[var(--muted)]">
          Har du redan ett konto?{" "}
          <Link href="/logga-in" className="text-[var(--lime)] hover:underline">
            Logga in
          </Link>
        </p>
      </div>
    </main>
  );
}
