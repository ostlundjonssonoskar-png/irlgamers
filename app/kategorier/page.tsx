import { CategoryTile } from "@/components/CategoryTile";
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
    <main className="page-wrap">
      <p className="eyebrow">Utforska</p>
      <h1 className="display mt-2 text-4xl text-white">Kategorier</h1>
      <p className="mt-2 text-sm text-[#8ea2cc]">Välj ett spel eller en kategori för att hitta kanaler.</p>
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {categories.map((category) => (
          <CategoryTile key={category.id} category={category} />
        ))}
      </div>
    </main>
  );
}
