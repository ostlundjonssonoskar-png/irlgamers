import type { Film } from "@/lib/films";
import { getPlan, type PlanId } from "@/lib/plans";
import { isHlsUrl } from "@/lib/urls";

export function pickPlaybackUrl(
  film: Film,
  maxHeight: number,
): string {
  const sources = [
    { height: 720, url: film.videoUrl720 },
    { height: 1080, url: film.videoUrl1080 },
    { height: 2160, url: film.videoUrl4k },
  ].filter((source): source is { height: number; url: string } =>
    Boolean(source.url),
  );

  if (sources.length === 0) {
    return film.videoUrl;
  }

  const eligible = sources
    .filter((source) => source.height <= maxHeight)
    .sort((a, b) => b.height - a.height);
  if (eligible[0]) {
    return eligible[0].url;
  }

  return sources.sort((a, b) => a.height - b.height)[0]?.url ?? film.videoUrl;
}

export function playbackMaxHeight(planId: PlanId | "admin"): number {
  if (planId === "admin") {
    return 2160;
  }
  return getPlan(planId)?.maxHeight ?? 720;
}

export function sourceIsHls(url: string): boolean {
  return isHlsUrl(url);
}
