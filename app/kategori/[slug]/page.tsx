import { notFound } from "next/navigation";
import { CategoryCover } from "@/components/CategoryCover";
import { ChannelCard } from "@/components/ChannelCard";
import { getCategoryBySlug, listChannelsByCategory } from "@/lib/channels";
import { resolveCategoryCover } from "@/lib/covers";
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
  const cover = resolveCategoryCover(category.slug, category.coverUrl);
  const liveCount = channels.filter((channel) => channel.live).length;

  return (
    <main className="page-wrap">
      <div className="flex flex-wrap items-end gap-5">
        <div className="h-40 w-28 overflow-hidden rounded-xl border border-[#1c2c56] bg-[#0b1328] sm:h-48 sm:w-32">
          <CategoryCover src={cover} name={category.name} className="h-full w-full object-cover" />
        </div>
        <div>
          <p className="eyebrow">Kategori</p>
          <h1 className="display mt-2 text-4xl text-white">{category.name}</h1>
          <p className="mt-2 text-sm text-[#8ea2cc]">
            {liveCount === 0
              ? "Ingen sänder i den här kategorin just nu."
              : liveCount === 1
                ? "1 kanal sänder live."
                : `${liveCount} kanaler sänder live.`}
          </p>
        </div>
      </div>
      {channels.length === 0 ? (
        <p className="mt-8 text-[var(--muted)]">Inga kanaler i den här kategorin ännu.</p>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {channels.map((channel) => (
            <ChannelCard key={channel.id} channel={channel} />
          ))}
        </div>
      )}
    </main>
  );
}
