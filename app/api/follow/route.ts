import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { toggleFollow } from "@/lib/channels";
import { hasDatabaseUrl } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Logga in." }, { status: 401 });
  }
  if (!hasDatabaseUrl()) {
    return NextResponse.json({ error: "Databasen saknas." }, { status: 503 });
  }
  const body = (await request.json().catch(() => null)) as { channelId?: string } | null;
  if (!body?.channelId) {
    return NextResponse.json({ error: "Kanal saknas." }, { status: 400 });
  }
  const following = await toggleFollow(user.id, body.channelId);
  return NextResponse.json({ following });
}
