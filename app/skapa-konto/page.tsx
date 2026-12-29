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
      <div className="rounded-3xl border border-white/10 bg-[#12141c] p-6 shadow-2xl sm:p-8">
        <h1 className="text-2xl font-semibold text-white">Skapa konto</h1>
        <p className="mt-2 text-sm text-zinc-400">
          Skapa ett konto för att kunna titta på filmerna.
        </p>
        <div className="mt-6">
          <AuthForm
            action={signupAction}
            submitLabel="Skapa konto"
            includeConfirm
          />
        </div>
        <p className="mt-5 text-sm text-zinc-400">
          Har du redan ett konto?{" "}
          <Link href="/logga-in" className="text-amber-300 hover:underline">
            Logga in
          </Link>
        </p>
      </div>
    </main>
  );
}
