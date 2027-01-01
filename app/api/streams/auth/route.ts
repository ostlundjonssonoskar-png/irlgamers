import { NextResponse } from "next/server";
import { getChannelByIngestId } from "@/lib/channels";
import { hasDatabaseUrl } from "@/lib/db";
import {
  publishTokenMatches,
  readPublishAttempt,
  streamAuthSecret,
} from "@/lib/stream-auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!streamAuthSecret()) {
    return new NextResponse("Unavailable", { status: 503 });
  }

  const payload = (await request.json().catch(() => null)) as {
    action?: string;
    path?: string;
    query?: string;
    token?: string;
    password?: string;
  } | null;
  if (!payload) {
    return new NextResponse("Invalid JSON", { status: 400 });
  }

  const action = payload.action ?? "";
  if (action === "read" || action === "playback" || action === "api") {
    return new NextResponse(null, { status: 204 });
  }

  const attempt = readPublishAttempt(payload);
  if (!attempt || !publishTokenMatches(attempt.channelId, attempt.version, attempt.token)) {
    console.error("RTMPS publish auth rejected", {
      action: payload.action ?? "",
      hasPath: Boolean(payload.path),
      hasQuery: Boolean(payload.query),
    });
    return new NextResponse("Unauthorized", { status: 401 });
  }

  if (!hasDatabaseUrl()) {
    return new NextResponse("Unavailable", { status: 503 });
  }

  const channel = await getChannelByIngestId(attempt.channelId);
  if (!channel || channel.banned || channel.keyVersion !== attempt.version) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  return new NextResponse(null, { status: 204 });
}
