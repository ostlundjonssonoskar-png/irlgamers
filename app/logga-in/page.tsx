import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { loginAction } from "@/app/actions/auth";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

type LoginPageProps = {
  searchParams: Promise<{ next?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const user = await getSessionUser();
  if (user) {
    redirect("/");
  }

  const params = await searchParams;
  const nextPath = params.next?.startsWith("/") ? params.next : "/";

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
      <div className="rounded-3xl border border-white/10 bg-[#12141c] p-6 shadow-2xl sm:p-8">
        <h1 className="text-2xl font-semibold text-white">Logga in</h1>
        <p className="mt-2 text-sm text-zinc-400">
          Logga in för att se filmerna på IRLGamers.
        </p>
        <div className="mt-6">
          <AuthForm action={loginAction} submitLabel="Logga in" nextPath={nextPath} />
        </div>
        <p className="mt-5 text-sm text-zinc-400">
          Inget konto än?{" "}
          <Link href="/skapa-konto" className="text-amber-300 hover:underline">
            Skapa konto
          </Link>
        </p>
      </div>
    </main>
  );
}
