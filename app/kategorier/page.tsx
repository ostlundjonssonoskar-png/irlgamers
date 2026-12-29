import Link from "next/link";
import { listCategories } from "@/lib/channels";
import { hasDatabaseUrl } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  if (!hasDatabaseUrl()) {
    return (
      <main className="px-4 py-16 text-center text-[var(--muted)]">Databasen är inte ansluten.</main>
    );
  }
  const categories = await listCategories();
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <h1 className="display text-5xl text-[var(--paper)]">Kategorier</h1>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {categories.map((category) => (
          <Link
            key={category.id}
            href={`/kategori/${category.slug}`}
            className="card flex min-h-28 items-end text-lg text-white"
          >
            {category.name}
          </Link>
        ))}
      </div>
    </main>
  );
}
