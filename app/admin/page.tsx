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
        <h1 className="display text-4xl text-[var(--paper)]">Admin är inte tillgängligt</h1>
        <p className="mt-2 text-[var(--muted)]">Databasen är inte ansluten.</p>
      </main>
    );
  }

  if (!user.isAdmin) {
    const canClaim = isOwnerEmail(user.email);
    return (
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-12">
        <div className="panel p-6 sm:p-8">
          <p className="eyebrow">Admin</p>
          <h1 className="display mt-4 text-5xl text-[var(--paper)]">Ingen behörighet</h1>
          {canClaim ? (
            <>
              <p className="mt-2 text-sm text-[var(--muted)]">
                Du är inloggad med ägarkontot. Ange installationskoden för att
                bli administratör. Koden lagras inte i webbläsaren och behövs
                bara en gång.
              </p>
              <div className="mt-6">
                <ClaimAdminForm />
              </div>
            </>
          ) : (
            <p className="mt-2 text-sm text-[var(--muted)]">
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
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-5 py-10 sm:px-8">
      <div>
        <p className="eyebrow">Admin</p>
        <h1 className="display mt-4 text-5xl text-[var(--paper)]">Hantera filmer</h1>
        <p className="mt-2 text-[var(--muted)]">
          Lägg till filmer med titel, beskrivning, år, genre, affisch och video.
        </p>
      </div>

      <section className="panel p-5 sm:p-6">
        <h2 className="display mb-2 text-3xl text-[var(--paper)]">Reklam för 720p-planen</h2>
        <p className="mb-4 text-sm text-[var(--muted)]">
          Visas som en kort paus innan uppspelning för planen 720p med reklam.
          Om ingen reklam är sparad hoppas pausen över.
        </p>
        <AdSettingsForm
          currentUrl={ad?.url ?? ""}
          currentKind={ad?.kind ?? "video"}
        />
      </section>

      <section className="panel p-5 sm:p-6">
        <h2 className="display mb-4 text-3xl text-[var(--paper)]">Ny film</h2>
        <FilmForm blobEnabled={blobEnabled} />
      </section>

      <section className="space-y-3">
        <h2 className="display text-3xl text-[var(--paper)]">Befintliga filmer</h2>
        {films.length === 0 ? (
          <p className="panel border-dashed px-4 py-8 text-center text-[var(--muted)]">
            Inga filmer är tillagda ännu.
          </p>
        ) : (
          <ul className="space-y-3">
            {films.map((film) => (
              <li
                key={film.id}
                className="panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-semibold text-[var(--paper)]">{film.title}</p>
                  <p className="text-sm text-[var(--muted)]">
                    {film.year} · {film.genre}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/admin/film/${film.id}`}
                    className="btn-secondary min-h-10 px-3 text-sm"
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
