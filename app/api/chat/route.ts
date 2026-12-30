import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getChannelRecordBySlug } from "@/lib/channels";
import { hasDatabaseUrl, query } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!hasDatabaseUrl()) {
    return NextResponse.json({ messages: [] });
  }
  const url = new URL(request.url);
  const slug = url.searchParams.get("channel") ?? "";
  const after = Number(url.searchParams.get("after") ?? "0");
  const channel = await getChannelRecordBySlug(slug);
  if (!channel || channel.banned) {
    return NextResponse.json({ error: "Kanalen finns inte." }, { status: 404 });
  }

  const result = await query<{
    id: string;
    body: string;
    created_at: Date;
    name: string | null;
    kind: string;
    buyers_amount: number | null;
  }>(
    `SELECT m.id::text, m.body, m.created_at, m.kind, m.buyers_amount,
            COALESCE(c.display_name, u.username, 'Tittare') AS name
     FROM live_chat_messages m
     JOIN users u ON u.id = m.user_id
     LEFT JOIN live_channels c ON c.user_id = u.id
     WHERE m.channel_id = $1 AND m.deleted = FALSE AND m.id > $2
     ORDER BY m.id
     LIMIT 100`,
    [channel.id, Number.isFinite(after) ? after : 0],
  );

  return NextResponse.json({
    messages: result.rows.map((row) => ({
      id: row.id,
      body: row.body,
      name: row.name || "Tittare",
      kind: row.kind,
      buyersAmount: row.buyers_amount,
      createdAt: row.created_at,
    })),
  });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Logga in för att chatta." }, { status: 401 });
  }
  if (!hasDatabaseUrl()) {
    return NextResponse.json({ error: "Chatten är inte tillgänglig." }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as {
    channel?: string;
    body?: string;
  } | null;
  const text = body?.body?.trim() ?? "";
  if (!body?.channel || text.length < 1 || text.length > 300) {
    return NextResponse.json({ error: "Meddelandet är ogiltigt." }, { status: 400 });
  }

  const channel = await getChannelRecordBySlug(body.channel);
  if (!channel || channel.banned) {
    return NextResponse.json({ error: "Kanalen finns inte." }, { status: 404 });
  }

  await query(
    "INSERT INTO live_chat_messages (channel_id, user_id, body) VALUES ($1, $2, $3)",
    [channel.id, user.id, text],
  );
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const user = await getSessionUser();
  if (!user?.isAdmin) {
    return NextResponse.json({ error: "Ingen behörighet." }, { status: 403 });
  }
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Meddelande saknas." }, { status: 400 });
  }
  await query("UPDATE live_chat_messages SET deleted = TRUE WHERE id = $1", [id]);
  return NextResponse.json({ ok: true });
}
