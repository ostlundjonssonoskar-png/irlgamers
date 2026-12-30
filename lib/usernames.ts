const RESERVED = new Set([
  "admin",
  "api",
  "foljer",
  "installera",
  "kanal",
  "kategori",
  "kategorier",
  "logga-in",
  "min-kanal",
  "profil",
  "ps5",
  "skapa-konto",
  "studio",
  "tv",
]);

export function normalizeUsername(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/å/g, "a")
    .replace(/ä/g, "a")
    .replace(/ö/g, "o")
    .replace(/[^a-z0-9_-]+/g, "")
    .slice(0, 25);
}

export function isValidUsername(value: string): boolean {
  return /^[a-z0-9][a-z0-9_-]{2,24}$/.test(value) && !RESERVED.has(value);
}

export function fallbackUsername(userId: string): string {
  return `user${userId}`;
}
