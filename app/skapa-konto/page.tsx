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
    <main className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-[radial-gradient(ellipse_at_top,rgba(37,99,235,0.3),transparent_60%),#060b18] px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <img src="/irlgamers-logo.png" alt="irlgamers.se" className="h-12 w-12 rounded-lg" />
        </div>
        <div className="rounded-2xl border border-blue-400/20 bg-[#0b1328]/90 p-6 shadow-2xl sm:p-8">
          <h1 className="text-2xl font-bold text-white">Skapa konto</h1>
          <p className="mt-1 text-sm text-slate-400">
            Skapa ett konto för att chatta, följa kanaler och sända live. Att titta är gratis.
          </p>
          <div className="mt-6">
            <AuthForm
              action={signupAction}
              submitLabel="Skapa konto"
              includeConfirm
              includeUsername
            />
          </div>
          <p className="mt-5 text-center text-sm text-slate-400">
            Har du redan ett konto?{" "}
            <Link href="/logga-in" className="font-semibold text-[#4a8dff]">
              Logga in
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
