import { channelAdsConfigured } from "@/lib/creator-program";

export function ChannelAdSlot({ approved }: { approved: boolean }) {
  if (!approved || !channelAdsConfigured()) {
    return null;
  }

  return (
    <aside
      className="mx-3 mt-4 min-h-24 rounded-xl border border-[#1c2c56] bg-[#0b1328] lg:mx-0"
      data-ad-slot="channel"
      aria-label="Annonsplats"
    />
  );
}
