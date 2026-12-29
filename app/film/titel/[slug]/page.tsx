import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StreamDetail } from "@/components/stream/StreamDetail";
import { StreamShell } from "@/components/stream/StreamShell";
import { STREAM_CATALOG, getStreamTitle } from "@/lib/stream/catalog";

type TitlePageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return STREAM_CATALOG.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({
  params,
}: TitlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const title = getStreamTitle(slug);
  return {
    title: title ? title.title : "Titel saknas",
  };
}

export default async function StreamTitlePage({ params }: TitlePageProps) {
  const { slug } = await params;
  const title = getStreamTitle(slug);
  if (!title) {
    notFound();
  }

  return (
    <StreamShell>
      <StreamDetail title={title} />
    </StreamShell>
  );
}
