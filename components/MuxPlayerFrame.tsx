import { muxPlayerSrc } from "@/lib/mux";

type MuxPlayerFrameProps = {
  playbackId: string;
  title: string;
  viewerUserId?: string;
};

export function MuxPlayerFrame({ playbackId, title, viewerUserId }: MuxPlayerFrameProps) {
  const src = muxPlayerSrc(playbackId, { title, viewerUserId });
  if (!src) {
    return (
      <div className="flex aspect-video items-center justify-center bg-[#050914] text-[var(--muted)]">
        Sändningen kunde inte spelas upp.
      </div>
    );
  }

  return (
    <iframe
      src={src}
      title={title}
      style={{ aspectRatio: "16 / 9", width: "100%", border: 0 }}
      allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
      allowFullScreen
    />
  );
}
