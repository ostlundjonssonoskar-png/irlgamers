import { NextResponse } from "next/server";
import { getChannelByStream, getChannelRecordBySlug } from "@/lib/channels";
import { hasDatabaseUrl } from "@/lib/db";

export const dynamic = "force-dynamic";

type AuthBody = {
  user?: string;
  password?: string;
  token?: string;
  action?: string;
  path?: string;
  query?: string;
};

function secretOk(request: Request): boolean {
  const expected = process.env.MEDIA_AUTH_SECRET;
  if (!expected) {
    return false;
  }
  const url = new URL(request.url);
  return url.searchParams.get("token") === expected;
}

function credentials(body: AuthBody): { user: string; password: string } {
  const query = new URLSearchParams(body.query ?? "");
  const user = body.user || query.get("user") || "";
  const password = body.password || query.get("pass") || body.token || "";
  return { user, password };
}

export async function POST(request: Request) {
  if (!secretOk(request) || !hasDatabaseUrl()) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as AuthBody;
  const action = body.action ?? "";
  const path = (body.path ?? "").replace(/^\/+/, "");

  if (action === "read" || action === "playback") {
    const channel = path ? await getChannelRecordBySlug(path) : null;
    if (!channel || channel.banned) {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
    return new NextResponse(null, { status: 200 });
  }

  if (action !== "publish") {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const { password } = credentials(body);
  if (!path || !password) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const channel = await getChannelByStream(path, password);
  if (!channel || channel.banned) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  return new NextResponse(null, { status: 200 });
}
