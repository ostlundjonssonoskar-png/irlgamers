import type { Metadata } from "next";
import { StreamHome } from "@/components/stream/StreamHome";
import { StreamShell } from "@/components/stream/StreamShell";
import type { StreamKind } from "@/lib/stream/catalog";

export const metadata: Metadata = {
  title: "Film",
  description: "Titta på demofilmer och serier hos IRLGamers.",
};

type FilmHomeProps = {
  searchParams: Promise<{
    q?: string;
    typ?: string;
    genre?: string;
    vy?: string;
  }>;
};

function parseKind(value: string | undefined): StreamKind | "" {
  return value === "film" || value === "serie" ? value : "";
}

export default async function FilmHomePage({ searchParams }: FilmHomeProps) {
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const kind = parseKind(params.typ);
  const genre = params.genre?.trim() ?? "";
  const view = params.vy?.trim() ?? "";

  return (
    <StreamShell initialQuery={q}>
      <StreamHome q={q} kind={kind} genre={genre} view={view} />
    </StreamShell>
  );
}
