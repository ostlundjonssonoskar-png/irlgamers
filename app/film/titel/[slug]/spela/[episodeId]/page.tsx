import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StreamPlayer } from "@/components/stream/StreamPlayer";
import { StreamShell } from "@/components/stream/StreamShell";
import { getEpisode, getStreamTitle } from "@/lib/stream/catalog";

type PlayEpisodePageProps = {
  params: Promise<{ slug: string; episodeId: string }>;
};

export async function generateMetadata({
  params,
}: PlayEpisodePageProps): Promise<Metadata> {
  const { slug, episodeId } = await params;
  const title = getStreamTitle(slug);
  const episode = title ? getEpisode(title, episodeId) : undefined;
  return {
    title: title && episode ? `${title.title}: ${episode.title}` : "Spela avsnitt",
  };
}

export default async function PlayEpisodePage({ params }: PlayEpisodePageProps) {
  const { slug, episodeId } = await params;
  const title = getStreamTitle(slug);
  if (!title || title.kind !== "serie") {
    notFound();
  }
  const episode = getEpisode(title, episodeId);
  if (!episode) {
    notFound();
  }

  return (
    <StreamShell>
      <StreamPlayer title={title} episode={episode} src={episode.videoUrl} />
    </StreamShell>
  );
}
