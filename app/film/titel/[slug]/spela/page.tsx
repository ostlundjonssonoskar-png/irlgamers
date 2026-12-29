import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { StreamPlayer } from "@/components/stream/StreamPlayer";
import { StreamShell } from "@/components/stream/StreamShell";
import { getDefaultEpisode, getStreamTitle } from "@/lib/stream/catalog";

type PlayPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: PlayPageProps): Promise<Metadata> {
  const { slug } = await params;
  const title = getStreamTitle(slug);
  return { title: title ? `Spela ${title.title}` : "Spela" };
}

export default async function PlayMoviePage({ params }: PlayPageProps) {
  const { slug } = await params;
  const title = getStreamTitle(slug);
  if (!title) {
    notFound();
  }

  if (title.kind === "serie") {
    const episode = getDefaultEpisode(title);
    if (!episode) {
      notFound();
    }
    redirect(`/film/titel/${title.slug}/spela/${episode.id}`);
  }

  if (!title.videoUrl) {
    notFound();
  }

  return (
    <StreamShell>
      <StreamPlayer title={title} src={title.videoUrl} />
    </StreamShell>
  );
}
