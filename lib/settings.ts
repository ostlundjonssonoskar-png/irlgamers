import { query } from "@/lib/db";

export type AdCreative = {
  url: string;
  kind: "video" | "image";
};

export async function getSetting(key: string): Promise<string | null> {
  const result = await query<{ value: string }>(
    "SELECT value FROM site_settings WHERE key = $1",
    [key],
  );
  return result.rows[0]?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  await query(
    `INSERT INTO site_settings (key, value, updated_at)
     VALUES ($1, $2, now())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
    [key, value],
  );
}

export async function deleteSetting(key: string): Promise<void> {
  await query("DELETE FROM site_settings WHERE key = $1", [key]);
}

export async function getAdCreative(): Promise<AdCreative | null> {
  const url = await getSetting("ad_media_url");
  if (!url) {
    return null;
  }
  const kindValue = await getSetting("ad_media_kind");
  const kind = kindValue === "image" ? "image" : "video";
  return { url, kind };
}
