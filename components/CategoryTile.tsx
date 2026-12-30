import Link from "next/link";
import { CategoryCover } from "@/components/CategoryCover";
import { resolveCategoryCover } from "@/lib/covers";
import type { LiveCategory } from "@/lib/channels";

type CategoryTileProps = {
  category: LiveCategory;
};

export function CategoryTile({ category }: CategoryTileProps) {
  const cover = resolveCategoryCover(category.slug, category.coverUrl);

  return (
    <Link href={`/kategori/${category.slug}`} className="category-tile group">
      <div className="category-tile-art">
        <CategoryCover src={cover} name={category.name} className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.04]" />
      </div>
      <p className="mt-2 truncate text-sm font-semibold text-white">{category.name}</p>
    </Link>
  );
}
