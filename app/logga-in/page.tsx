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
      <div className="panel p-6 sm:p-8">
        <p className="eyebrow">IRLGamers-konto</p>
        <h1 className="display mt-4 text-5xl text-[var(--paper)]">Logga in</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Logga in för att chatta, följa kanaler och sända live.
        </p>
        <div className="mt-6">
          <AuthForm action={loginAction} submitLabel="Logga in" nextPath={nextPath} />
        </div>
        <p className="mt-4 text-sm">
          <Link href="/glomt-losenord" className="text-[var(--lime)] hover:underline">
            Glömt lösenord?
          </Link>
        </p>
        <p className="mt-5 text-sm text-[var(--muted)]">
          Inget konto än?{" "}
          <Link href="/skapa-konto" className="text-[var(--lime)] hover:underline">
            Skapa konto
          </Link>
        </p>
      </div>
    </main>
  );
}
