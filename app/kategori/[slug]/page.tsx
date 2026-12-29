import { notFound } from "next/navigation";
import { ChannelCard } from "@/components/ChannelCard";
import { getCategoryBySlug, listChannelsByCategory } from "@/lib/channels";
import { hasDatabaseUrl } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!hasDatabaseUrl()) {
    notFound();
  }
  const category = await getCategoryBySlug(slug);
  if (!category) {
    notFound();
  }
  const channels = await listChannelsByCategory(category.id);
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <h1 className="display text-5xl text-[var(--paper)]">{category.name}</h1>
      {channels.length === 0 ? (
        <p className="mt-4 text-[var(--muted)]">Inga kanaler i den här kategorin ännu.</p>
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
