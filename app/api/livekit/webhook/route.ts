import { WebhookReceiver } from "livekit-server-sdk";
import { NextResponse } from "next/server";
import { hasDatabaseUrl } from "@/lib/db";
import { livekitConfigured, refreshRoomLiveState, setRoomLiveState } from "@/lib/livekit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const key = process.env.LIVEKIT_API_KEY?.trim();
  const secret = process.env.LIVEKIT_API_SECRET?.trim();
  if (!livekitConfigured() || !key || !secret) {
    return new NextResponse("Unavailable", { status: 503 });
  }

  const body = await request.text();
  const receiver = new WebhookReceiver(key, secret);
  let event;
  try {
    event = await receiver.receive(body, request.headers.get("Authorization") ?? undefined);
  } catch {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const room = event.room?.name;
  if (!room || !hasDatabaseUrl()) {
    return new NextResponse(null, { status: 204 });
  }

  if (event.event === "room_finished") {
    await setRoomLiveState(room, false, 0);
    return new NextResponse(null, { status: 204 });
  }

  if (
    event.event === "participant_joined" ||
    event.event === "participant_left" ||
    event.event === "participant_connection_aborted" ||
    event.event === "track_published" ||
    event.event === "track_unpublished"
  ) {
    await refreshRoomLiveState(room);
  }

  return new NextResponse(null, { status: 204 });
}
