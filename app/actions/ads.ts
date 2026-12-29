"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { hasDatabaseUrl } from "@/lib/db";
import { deleteSetting, setSetting } from "@/lib/settings";
import { isBlockedMediaHost, parseHttpUrl } from "@/lib/urls";

export type AdFormState = {
  error?: string;
  success?: string;
};

export async function saveAdAction(
  _prev: AdFormState,
  formData: FormData,
): Promise<AdFormState> {
  if (!hasDatabaseUrl()) {
    return { error: "Databasen är inte konfigurerad ännu." };
  }
  try {
    await requireAdmin();
  } catch {
    return { error: "Endast administratörer kan ändra reklam." };
  }

  const urlValue = String(formData.get("adUrl") ?? "").trim();
  const kindValue = String(formData.get("adKind") ?? "video");

  if (!urlValue) {
    await deleteSetting("ad_media_url");
    await deleteSetting("ad_media_kind");
    revalidatePath("/admin");
    return { success: "Reklamen är borttagen. 720p-planen hoppar över pausen." };
  }

  const parsed = parseHttpUrl(urlValue);
  if (!parsed) {
    return { error: "Ange en giltig http- eller https-adress för reklamen." };
  }
  if (isBlockedMediaHost(parsed)) {
    return { error: "Länkar från streamingtjänster är inte tillåtna." };
  }

  const kind = kindValue === "image" ? "image" : "video";
  await setSetting("ad_media_url", parsed.toString());
  await setSetting("ad_media_kind", kind);
  revalidatePath("/admin");
  return { success: "Reklamen är sparad." };
}
