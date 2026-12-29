import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { hasDatabaseUrl } from "@/lib/db";
import { getFilm } from "@/lib/films";
import { saveWatchProgress } from "@/lib/library";
import {
  getSubscriptionForUser,
  isActiveSubscription,
} from "@/lib/subscriptions";

export async function POST(request: Request): Promise<NextResponse> {
  if (!hasDatabaseUrl()) {
    return NextResponse.json({ error: "Databas saknas." }, { status: 503 });
  }

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Inte inloggad." }, { status: 401 });
  }

  const subscription = await getSubscriptionForUser(user.id);
  if (!user.isAdmin && !isActiveSubscription(subscription)) {
    return NextResponse.json({ error: "Ingen åtkomst." }, { status: 403 });
  }

  const body = (await request.json()) as {
    filmId?: string;
    positionSeconds?: number;
    durationSeconds?: number | null;
  };

  const filmId = String(body.filmId ?? "");
  const positionSeconds = Number(body.positionSeconds);
  const durationSeconds =
    body.durationSeconds == null ? null : Number(body.durationSeconds);

  if (!/^\d+$/.test(filmId) || !Number.isFinite(positionSeconds) || positionSeconds < 0) {
    return NextResponse.json({ error: "Ogiltig data." }, { status: 400 });
  }

  const film = await getFilm(filmId);
  if (!film) {
    return NextResponse.json({ error: "Filmen finns inte." }, { status: 404 });
  }

  await saveWatchProgress({
    userId: user.id,
    filmId,
    positionSeconds,
    durationSeconds:
      durationSeconds != null && Number.isFinite(durationSeconds)
        ? durationSeconds
        : null,
  });

  return NextResponse.json({ ok: true });
}
