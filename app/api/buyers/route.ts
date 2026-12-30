import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getBuyersWallet, sendBuyers } from "@/lib/buyers";
import { getChannelBySlug } from "@/lib/channels";
import { hasDatabaseUrl } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Logga in för att se saldot." }, { status: 401 });
  }
  if (!hasDatabaseUrl()) {
    return NextResponse.json({ balance: 0, received: 0 });
  }
  const wallet = await getBuyersWallet(user.id);
  return NextResponse.json(wallet);
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Logga in för att skicka Buyers." }, { status: 401 });
  }
  if (!hasDatabaseUrl()) {
    return NextResponse.json({ error: "Buyers är inte tillgängligt." }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as {
    channel?: string;
    amount?: number;
    message?: string;
  } | null;
  const amount = Number(body?.amount);
  if (!body?.channel || !Number.isInteger(amount)) {
    return NextResponse.json({ error: "Ogiltig förfrågan." }, { status: 400 });
  }

  const channel = await getChannelBySlug(body.channel);
  if (!channel || channel.banned) {
    return NextResponse.json({ error: "Kanalen finns inte." }, { status: 404 });
  }

  try {
    const result = await sendBuyers({
      senderId: user.id,
      channelId: channel.id,
      streamerId: channel.userId,
      amount,
      message: body.message,
    });
    return NextResponse.json({ ok: true, balance: result.balance });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Buyers kunde inte skickas." },
      { status: 400 },
    );
  }
}
