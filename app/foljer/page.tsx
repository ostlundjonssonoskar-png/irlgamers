import { redirect } from "next/navigation";
import { ChannelCard } from "@/components/ChannelCard";
import { getSessionUser } from "@/lib/auth";
import { listFollowedChannels } from "@/lib/channels";
import { hasDatabaseUrl } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function FollowingPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/logga-in?next=/foljer");
  }
  if (!hasDatabaseUrl()) {
    return (
      <main className="px-4 py-16 text-center text-[var(--muted)]">Databasen är inte ansluten.</main>
    );
  }
  const channels = await listFollowedChannels(user.id);
  return (
    <main className="page-wrap">
      <p className="eyebrow">Ditt bibliotek</p>
      <h1 className="display mt-2 text-4xl text-white">Följer</h1>
      {channels.length === 0 ? (
        <p className="mt-4 text-[var(--muted)]">Du följer inga kanaler ännu.</p>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {channels.map((channel) => (
            <ChannelCard key={channel.id} channel={channel} />
          ))}
        </div>
      )}
    </main>
  );
}
