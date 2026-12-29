import { fetchMediaHls, isPlaybackPath, rewritePlaylist } from "@/lib/hls-upstream";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  const joined = path.join("/");
  if (!isPlaybackPath(joined)) {
    return new Response("Not found", { status: 404 });
  }

  const upstream = await fetchMediaHls(joined);
  if (!upstream) {
    return new Response("Not found", { status: 404 });
  }

  const contentType = upstream.headers.get("content-type") ?? "application/octet-stream";
  if (joined.endsWith(".m3u8")) {
    const playlist = rewritePlaylist(await upstream.text());
    return new Response(playlist, {
      status: upstream.status,
      headers: {
        "Content-Type": "application/vnd.apple.mpegurl",
        "Cache-Control": "no-store",
      },
    });
  }

  return new Response(upstream.body, {
    status: upstream.status,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "no-store",
    },
  });
}
