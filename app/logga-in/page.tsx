import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { loginAction } from "@/app/actions/auth";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const user = await getSessionUser();
  if (user) {
    redirect("/");
  }
  const params = await searchParams;
  const nextPath = params.next?.startsWith("/") ? params.next : "/";

  return (
    <main className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-[radial-gradient(ellipse_at_top,rgba(37,99,235,0.3),transparent_60%),#060b18] px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <img src="/irlgamers-logo.png" alt="IRLGamers" className="h-12 w-12 rounded-lg object-cover" />
        </div>
        <div className="rounded-2xl border border-blue-400/20 bg-[#0b1328]/90 p-6 shadow-2xl sm:p-8">
          <h1 className="text-2xl font-bold text-white">Logga in</h1>
          <p className="mt-1 text-sm text-slate-400">Välkommen tillbaka till IRLGamers.</p>
          <div className="mt-6">
            <AuthForm action={loginAction} submitLabel="Logga in" nextPath={nextPath} />
          </div>
          <p className="mt-4 text-sm">
            <Link href="/glomt-losenord" className="text-[#4a8dff] hover:underline">
              Glömt lösenord?
            </Link>
          </p>
          <p className="mt-5 text-center text-sm text-slate-400">
            Inget konto än?{" "}
            <Link href="/skapa-konto" className="font-semibold text-[#4a8dff]">
              Skapa konto
            </Link>
          </p>
        </div>
        <p className="mt-4 text-center text-sm">
          <Link href="/" className="text-slate-400 hover:text-white">
            Fortsätt titta utan konto
          </Link>
        </p>
      </div>
    </main>
  );
}
