import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { FilmForm } from "@/components/FilmForm";
import { getSessionUser } from "@/lib/auth";
import { hasDatabaseUrl } from "@/lib/db";
import { getFilm } from "@/lib/films";
import { blobUploadsEnabled } from "@/lib/urls";

export const dynamic = "force-dynamic";

type EditFilmPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditFilmPage({ params }: EditFilmPageProps) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/logga-in?next=/admin");
  }
  if (!user.isAdmin) {
    redirect("/admin");
  }
  if (!hasDatabaseUrl()) {
    redirect("/admin");
  }

  const { id } = await params;
  const film = await getFilm(id);
  if (!film) {
    notFound();
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
      <Link href="/admin" className="text-sm text-amber-300 hover:underline">
        ← Tillbaka till admin
      </Link>
      <div className="rounded-3xl border border-white/10 bg-[#12141c] p-5 sm:p-6">
        <h1 className="mb-4 text-2xl font-semibold text-white">Redigera film</h1>
        <FilmForm film={film} blobEnabled={blobUploadsEnabled()} />
      </div>
    </main>
  );
}
