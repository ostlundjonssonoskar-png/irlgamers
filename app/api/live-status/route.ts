import { NextResponse } from "next/server";
import { getChannelBySlug, listLiveChannels } from "@/lib/channels";
import { hasDatabaseUrl } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!hasDatabaseUrl()) {
    return NextResponse.json({ live: false, viewers: 0, channels: [] });
  }

  const slug = new URL(request.url).searchParams.get("slug")?.trim() ?? "";
  if (slug) {
    const channel = await getChannelBySlug(slug);
    if (!channel || channel.banned) {
      return NextResponse.json({ error: "Kanalen finns inte." }, { status: 404 });
    }
    return NextResponse.json({
      live: channel.live,
      viewers: channel.viewers,
    });
  }

  const channels = await listLiveChannels();
  return NextResponse.json({
    channels: channels.map((channel) => ({
      slug: channel.slug,
      displayName: channel.displayName,
      categoryName: channel.categoryName,
      viewers: channel.viewers,
      avatarUrl: channel.avatarUrl,
    })),
  });
}
