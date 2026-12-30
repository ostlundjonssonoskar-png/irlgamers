"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { setChannelBanned, slugify } from "@/lib/channels";
import { query } from "@/lib/db";
import { stopLiveRoom } from "@/lib/livekit";
import { reviewCreatorApplication } from "@/lib/monetization";

async function requireAdmin() {
  const user = await getSessionUser();
  if (!user?.isAdmin) {
    redirect("/admin");
  }
}

export async function banChannelAction(formData: FormData) {
  await requireAdmin();
  const channelId = String(formData.get("channelId") ?? "");
  const banned = String(formData.get("banned") ?? "") === "1";
  const slug = await setChannelBanned(channelId, banned);
  if (slug && banned) {
    await stopLiveRoom(slug);
  }
  revalidatePath("/admin");
  redirect("/admin");
}

export async function stopChannelAction(formData: FormData) {
  await requireAdmin();
  const slug = String(formData.get("slug") ?? "");
  if (slug) {
    await stopLiveRoom(slug);
  }
  revalidatePath("/admin");
  redirect("/admin");
}

export async function addCategoryAction(formData: FormData) {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const slug = slugify(name);
  if (name && slug) {
    await query(
      "INSERT INTO live_categories (slug, name, sort_order) VALUES ($1, $2, 200) ON CONFLICT (slug) DO NOTHING",
      [slug, name],
    );
  }
  revalidatePath("/admin");
  revalidatePath("/kategorier");
  redirect("/admin");
}

export async function updateCategoryCoverAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("categoryId") ?? "");
  const coverUrl = String(formData.get("coverUrl") ?? "").trim();
  if (id) {
    await query("UPDATE live_categories SET cover_url = $2 WHERE id = $1", [
      id,
      coverUrl || null,
    ]);
  }
  revalidatePath("/admin");
  revalidatePath("/kategorier");
  revalidatePath("/");
  redirect("/admin");
}

export async function reviewCreatorApplicationAction(formData: FormData) {
  const user = await getSessionUser();
  if (!user?.isAdmin) {
    redirect("/admin");
  }
  const applicationId = String(formData.get("applicationId") ?? "");
  const decision = String(formData.get("decision") ?? "");
  if (applicationId && (decision === "approved" || decision === "rejected")) {
    try {
      await reviewCreatorApplication({
        applicationId,
        adminUserId: user.id,
        decision,
      });
    } catch {
      redirect("/admin?ansokan=fel");
    }
  }
  revalidatePath("/admin");
  revalidatePath("/studio");
  redirect("/admin");
}

export async function deleteCategoryAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("categoryId") ?? "");
  if (id) {
    await query("DELETE FROM live_categories WHERE id = $1", [id]);
  }
  revalidatePath("/admin");
  revalidatePath("/kategorier");
  redirect("/admin");
}
