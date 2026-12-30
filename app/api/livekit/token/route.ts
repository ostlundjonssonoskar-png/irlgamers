import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getChannelBySlug } from "@/lib/channels";
import { hasDatabaseUrl } from "@/lib/db";
import { createLivekitToken, livekitConfigured, livekitUrl } from "@/lib/livekit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!livekitConfigured()) {
    return NextResponse.json({ error: "LiveKit är inte konfigurerat." }, { status: 503 });
  }
  if (!hasDatabaseUrl()) {
    return NextResponse.json({ error: "Databasen är inte ansluten." }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as { slug?: string; role?: string } | null;
  const slug = body?.slug?.trim() ?? "";
  const role = body?.role === "publish" ? "publish" : "subscribe";
  if (!slug) {
    return NextResponse.json({ error: "Kanalen saknas." }, { status: 400 });
  }

  const channel = await getChannelBySlug(slug);
  if (!channel || channel.banned) {
    return NextResponse.json({ error: "Kanalen är inte tillgänglig." }, { status: 404 });
  }

  const user = await getSessionUser();
  if (role === "publish") {
    if (!user) {
      return NextResponse.json({ error: "Logga in för att gå live." }, { status: 401 });
    }
    if (channel.userId !== user.id) {
      return NextResponse.json({ error: "Bara kanalägaren kan sända." }, { status: 403 });
    }
  }

  const identity =
    role === "publish"
      ? `publisher-${channel.id}`
      : user
        ? `viewer-user-${user.id}`
        : `viewer-${randomBytes(6).toString("hex")}`;
  const token = await createLivekitToken({
    room: channel.slug,
    identity,
    name: role === "publish" ? channel.displayName : "Tittare",
    publish: role === "publish",
  });
  if (!token) {
    return NextResponse.json({ error: "Kunde inte skapa en anslutning." }, { status: 503 });
  }

  return NextResponse.json({
    url: livekitUrl(),
    token,
    room: channel.slug,
  });
}
