"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import {
  ensureChannelForUser,
  rotateStreamKey,
  updateChannel,
} from "@/lib/channels";
import { hasDatabaseUrl } from "@/lib/db";
import { applyForCreatorProgram } from "@/lib/monetization";
import { parseHttpUrl } from "@/lib/urls";

function cleanImageUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  if (trimmed.startsWith("/")) {
    return trimmed.slice(0, 500);
  }
  return parseHttpUrl(trimmed)?.toString() ?? null;
}

export async function createChannelAction() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/logga-in?next=/studio");
  }
  if (!hasDatabaseUrl()) {
    redirect("/studio");
  }
  await ensureChannelForUser(user.id);
  revalidatePath("/studio");
  redirect("/studio");
}

export async function updateChannelAction(formData: FormData) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/logga-in?next=/studio");
  }
  const channel = await ensureChannelForUser(user.id);
  const title = String(formData.get("title") ?? "").trim().slice(0, 120);
  const categoryId = String(formData.get("categoryId") ?? "");
  await updateChannel(user.id, {
    title,
    displayName: channel.displayName,
    categoryId: categoryId || null,
  });
  revalidatePath("/studio");
  revalidatePath(`/kanal/${channel.slug}`);
  redirect("/studio");
}

export async function updateChannelProfileAction(formData: FormData) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/logga-in?next=/studio");
  }
  const channel = await ensureChannelForUser(user.id);
  const displayName = String(formData.get("displayName") ?? "").trim().slice(0, 40) || channel.displayName;
  const about = String(formData.get("about") ?? "").trim().slice(0, 600);
  await updateChannel(user.id, {
    title: channel.title,
    categoryId: channel.categoryId,
    displayName,
    about,
    avatarUrl: cleanImageUrl(String(formData.get("avatarUrl") ?? "")),
    bannerUrl: cleanImageUrl(String(formData.get("bannerUrl") ?? "")),
  });
  revalidatePath("/studio");
  revalidatePath(`/kanal/${channel.slug}`);
  revalidatePath("/", "layout");
  redirect("/studio");
}

export async function applyForCreatorProgramAction() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/logga-in?next=/studio");
  }
  if (!hasDatabaseUrl()) {
    redirect("/studio");
  }
  await ensureChannelForUser(user.id);
  try {
    await applyForCreatorProgram(user.id);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Ansökan kunde inte skickas.";
    redirect(`/studio?ansokan=${encodeURIComponent(message)}`);
  }
  revalidatePath("/studio");
  redirect("/studio");
}

export async function rotateKeyAction(formData?: FormData) {
  const user = await getSessionUser();
  const next = String(formData?.get("next") ?? "/studio");
  const returnTo = next === "/ps5" ? "/ps5" : "/studio";
  if (!user) {
    redirect(`/logga-in?next=${returnTo}`);
  }
  await ensureChannelForUser(user.id);
  try {
    await rotateStreamKey(user.id);
  } catch {
    redirect(`${returnTo}?nyckel=Streamingnyckeln%20kunde%20inte%20bytas.`);
  }
  revalidatePath("/studio");
  revalidatePath("/ps5");
  redirect(returnTo);
}
