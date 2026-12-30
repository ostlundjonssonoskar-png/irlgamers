"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import {
  createChannel,
  getChannelByUserId,
  rotateStreamKey,
  slugify,
  updateChannel,
} from "@/lib/channels";
import { hasDatabaseUrl } from "@/lib/db";

export async function createChannelAction(formData: FormData) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/logga-in?next=/studio");
  }
  if (!hasDatabaseUrl()) {
    redirect("/studio");
  }
  const displayName = String(formData.get("displayName") ?? "").trim();
  const slug = slugify(String(formData.get("slug") ?? displayName));
  if (displayName.length < 2 || slug.length < 2) {
    redirect("/studio?fel=namn");
  }
  const existing = await getChannelByUserId(user.id);
  if (!existing) {
    await createChannel({ userId: user.id, displayName, slug });
  }
  revalidatePath("/studio");
  redirect("/studio");
}

export async function updateChannelAction(formData: FormData) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/logga-in?next=/studio");
  }
  const title = String(formData.get("title") ?? "").trim().slice(0, 120);
  const displayName = String(formData.get("displayName") ?? "").trim().slice(0, 40);
  const categoryId = String(formData.get("categoryId") ?? "");
  await updateChannel(user.id, {
    title,
    displayName: displayName || "Kanal",
    categoryId: categoryId || null,
  });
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
  await rotateStreamKey(user.id);
  revalidatePath("/studio");
  revalidatePath("/ps5");
  redirect(returnTo);
}
