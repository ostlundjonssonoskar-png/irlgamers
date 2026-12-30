import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getChannelByUserId, listCategories, updateChannel } from "@/lib/channels";
import { hasDatabaseUrl } from "@/lib/db";
import { liveRtmpUrl, rtmpPublishUrl } from "@/lib/live-config";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Logga in för att gå live." }, { status: 401 });
  }
  if (!hasDatabaseUrl()) {
    return NextResponse.json({ error: "Databasen är inte ansluten." }, { status: 503 });
  }

  const channel = await getChannelByUserId(user.id);
  if (!channel) {
    return NextResponse.json({ error: "Skapa en kanal innan du går live." }, { status: 404 });
  }
  if (channel.banned) {
    return NextResponse.json({ error: "Kanalen är avstängd." }, { status: 403 });
  }

  const serverUrl = liveRtmpUrl();
  if (!serverUrl || !channel.streamKey) {
    return NextResponse.json({ error: "Streamingnyckeln är inte tillgänglig." }, { status: 503 });
  }

  const categories = await listCategories();
  return NextResponse.json({
    serverUrl,
    streamKey: channel.streamKey,
    publishUrl: rtmpPublishUrl(serverUrl, channel.streamKey),
    title: channel.title,
    categoryId: channel.categoryId,
    channelSlug: channel.slug,
    categories: categories.map((category) => ({ id: category.id, name: category.name })),
  });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Logga in för att gå live." }, { status: 401 });
  }
  if (!hasDatabaseUrl()) {
    return NextResponse.json({ error: "Databasen är inte ansluten." }, { status: 503 });
  }

  const channel = await getChannelByUserId(user.id);
  if (!channel || channel.banned) {
    return NextResponse.json({ error: "Kanalen är inte tillgänglig." }, { status: 404 });
  }

  const body = (await request.json().catch(() => null)) as {
    title?: string;
    categoryId?: string | null;
    displayName?: string;
  } | null;
  const title = body?.title?.trim().slice(0, 120) ?? channel.title;
  const categoryId = body?.categoryId ? String(body.categoryId) : null;
  await updateChannel(user.id, {
    title,
    categoryId,
    displayName: channel.displayName,
  });
  return NextResponse.json({ ok: true });
}
