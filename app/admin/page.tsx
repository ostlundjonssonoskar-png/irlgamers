import { redirect } from "next/navigation";
import { ClaimAdminForm } from "@/components/ClaimAdminForm";
import { getSessionUser, isOwnerEmail } from "@/lib/auth";
import { listAllChannels, listCategories } from "@/lib/channels";
import { hasDatabaseUrl } from "@/lib/db";
import {
  addCategoryAction,
  banChannelAction,
  deleteCategoryAction,
  stopChannelAction,
  updateCategoryCoverAction,
} from "./actions";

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
                Du är inloggad med ägarkontot. Ange installationskoden för att bli admin.
              </p>
              <ClaimAdminForm />
            </>
          ) : (
            <p className="mt-2 text-sm text-[var(--muted)]">
              Bara ägaren kan hantera kanaler och kategorier.
            </p>
          )}
        </div>
      </main>
    );
  }

  const [channels, categories] = await Promise.all([listAllChannels(), listCategories()]);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-8">
      <div>
        <p className="eyebrow">Admin</p>
        <h1 className="display mt-2 text-5xl text-[var(--paper)]">Moderering</h1>
      </div>

      <section className="panel p-5">
        <h2 className="display text-3xl text-[var(--paper)]">Kanaler</h2>
        <div className="mt-4 space-y-3">
          {channels.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">Inga kanaler ännu.</p>
          ) : (
            channels.map((channel) => (
              <div key={channel.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] py-3">
                <div>
                  <p className="text-[var(--paper)]">
                    {channel.displayName} · /{channel.slug}
                  </p>
                  <p className="text-sm text-[var(--muted)]">
                    {channel.live ? "Live" : "Offline"}
                    {channel.banned ? " · Avstängd" : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <form action={stopChannelAction}>
                    <input type="hidden" name="slug" value={channel.ingestId ? `live/${channel.ingestId}` : ""} />
                    <button type="submit" className="btn-secondary min-h-10 px-3 text-sm">
                      Stoppa sändning
                    </button>
                  </form>
                  <form action={banChannelAction}>
                    <input type="hidden" name="channelId" value={channel.id} />
                    <input type="hidden" name="banned" value={channel.banned ? "0" : "1"} />
                    <button type="submit" className="btn-secondary min-h-10 px-3 text-sm">
                      {channel.banned ? "Återaktivera" : "Stäng av"}
                    </button>
                  </form>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="panel p-5">
        <h2 className="display text-3xl text-[var(--paper)]">Kategorier</h2>
        <form action={addCategoryAction} className="mt-4 flex flex-wrap gap-2">
          <input name="name" required placeholder="Ny kategori" className="field max-w-xs" />
          <button type="submit" className="btn-primary min-h-11 px-4">
            Lägg till
          </button>
        </form>
        <ul className="mt-4 space-y-2">
          {categories.map((category) => (
            <li key={category.id} className="space-y-2 border-b border-[var(--line)] py-3 text-sm text-[var(--soft)]">
              <div className="flex items-center justify-between gap-3">
                <span>{category.name}</span>
                <form action={deleteCategoryAction}>
                  <input type="hidden" name="categoryId" value={category.id} />
                  <button type="submit" className="text-[var(--muted)]">
                    Ta bort
                  </button>
                </form>
              </div>
              <form action={updateCategoryCoverAction} className="flex flex-wrap gap-2">
                <input type="hidden" name="categoryId" value={category.id} />
                <input
                  name="coverUrl"
                  defaultValue={category.coverUrl ?? ""}
                  placeholder="Omslagsbild, till exempel /covers/fortnite.jpg"
                  className="field min-w-[16rem] flex-1"
                />
                <button type="submit" className="btn-secondary min-h-10 px-3">
                  Spara omslag
                </button>
              </form>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
