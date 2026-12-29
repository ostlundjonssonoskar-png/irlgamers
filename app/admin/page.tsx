import Link from "next/link";
import { redirect } from "next/navigation";
import { AdSettingsForm } from "@/components/AdSettingsForm";
import { ClaimAdminForm } from "@/components/ClaimAdminForm";
import { DeleteFilmButton } from "@/components/DeleteFilmButton";
import { FilmForm } from "@/components/FilmForm";
import { getSessionUser, isOwnerEmail } from "@/lib/auth";
import { hasDatabaseUrl } from "@/lib/db";
import { listFilms } from "@/lib/films";
import { getAdCreative } from "@/lib/settings";
import { blobUploadsEnabled } from "@/lib/urls";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/logga-in?next=/admin");
  }

  if (!hasDatabaseUrl()) {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold text-white">Admin är inte tillgängligt</h1>
        <p className="mt-2 text-zinc-400">Databasen är inte ansluten.</p>
      </main>
    );
  }

  if (!user.isAdmin) {
    const canClaim = isOwnerEmail(user.email);
    return (
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-12">
        <div className="rounded-3xl border border-white/10 bg-[#12141c] p-6 sm:p-8">
          <h1 className="text-2xl font-semibold text-white">Ingen behörighet</h1>
          {canClaim ? (
            <>
              <p className="mt-2 text-sm text-zinc-400">
                Du är inloggad med ägarkontot. Ange installationskoden för att
                bli administratör. Koden lagras inte i webbläsaren och behövs
                bara en gång.
              </p>
              <div className="mt-6">
                <ClaimAdminForm />
              </div>
            </>
          ) : (
            <p className="mt-2 text-sm text-zinc-400">
              Bara administratörer kan lägga till, redigera eller ta bort filmer.
            </p>
          )}
        </div>
      </main>
    );
  }

  const films = await listFilms({});
  const blobEnabled = blobUploadsEnabled();
  const ad = await getAdCreative();

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6">
      <div>
        <p className="text-sm uppercase tracking-[0.2em] text-amber-300">Admin</p>
        <h1 className="mt-1 text-3xl font-semibold text-white">Hantera filmer</h1>
        <p className="mt-2 text-zinc-400">
          Lägg till filmer med titel, beskrivning, år, genre, affisch och video.
        </p>
      </div>

      <section className="rounded-3xl border border-white/10 bg-[#12141c] p-5 sm:p-6">
        <h2 className="mb-2 text-xl font-semibold text-white">Reklam för 720p-planen</h2>
        <p className="mb-4 text-sm text-zinc-400">
          Visas som en kort paus innan uppspelning för planen 720p med reklam.
          Om ingen reklam är sparad hoppas pausen över.
        </p>
        <AdSettingsForm
          currentUrl={ad?.url ?? ""}
          currentKind={ad?.kind ?? "video"}
        />
      </section>

      <section className="rounded-3xl border border-white/10 bg-[#12141c] p-5 sm:p-6">
        <h2 className="mb-4 text-xl font-semibold text-white">Ny film</h2>
        <FilmForm blobEnabled={blobEnabled} />
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">Befintliga filmer</h2>
        {films.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-white/15 px-4 py-8 text-center text-zinc-400">
            Inga filmer är tillagda ännu.
          </p>
        ) : (
          <ul className="space-y-3">
            {films.map((film) => (
              <li
                key={film.id}
                className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#12141c] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-semibold text-white">{film.title}</p>
                  <p className="text-sm text-zinc-400">
                    {film.year} · {film.genre}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/admin/film/${film.id}`}
                    className="rounded-lg border border-white/15 px-3 py-1.5 text-sm text-white hover:bg-white/5"
                  >
                    Redigera
                  </Link>
                  <DeleteFilmButton id={film.id} title={film.title} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
