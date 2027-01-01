const DEFAULT_COVERS: Record<string, string> = {
  fortnite: "/covers/fortnite.jpg",
  "just-chatting": "/covers/just-chatting.jpg",
  irl: "/covers/irl.jpg",
  "gta-v": "/covers/gta-v.jpg",
  minecraft: "/covers/minecraft.jpg",
  "counter-strike-2": "/covers/counter-strike-2.jpg",
  valorant: "/covers/valorant.jpg",
  "league-of-legends": "/covers/league-of-legends.jpg",
  "ea-fc": "/covers/ea-fc.jpg",
  rust: "/covers/rust.jpg",
  fivem: "/covers/fivem.jpg",
};

export function defaultCategoryCover(slug: string): string | null {
  return DEFAULT_COVERS[slug] ?? null;
}

export function resolveCategoryCover(slug: string, coverUrl?: string | null): string | null {
  const custom = coverUrl?.trim();
  if (custom) {
    return custom;
  }
  return defaultCategoryCover(slug);
}
