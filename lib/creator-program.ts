export const CREATOR_PROGRAM = {
  followersRequired: 50,
  streamDaysRequired: 3,
  averageViewersRequired: 45,
  minSessionSeconds: 10 * 60,
  sampleIntervalSeconds: 30,
  minViewerPresenceSeconds: 45,
  presenceStaleSeconds: 90,
  channelSubPriceOre: 4900,
  creatorShareBps: 5000,
  platformShareBps: 5000,
  currency: "sek",
  timeZone: "Europe/Stockholm",
} as const;

export const CHANNEL_SUB_KIND = "channel_sub";

export function paidChannelSubscriptionsEnabled(): boolean {
  return process.env.ENABLE_PAID_CHANNEL_SUBSCRIPTIONS === "true";
}

export function channelAdsConfigured(): boolean {
  return (
    process.env.CHANNEL_ADS_ENABLED === "true" &&
    Boolean(process.env.CHANNEL_AD_NETWORK?.trim())
  );
}

export function channelSubPriceLabel(): string {
  const kronor = CREATOR_PROGRAM.channelSubPriceOre / 100;
  return `${kronor.toLocaleString("sv-SE")} kr/mån`;
}

export function creatorShareOre(amountOre: number): number {
  if (!Number.isFinite(amountOre) || amountOre <= 0) {
    return 0;
  }
  return Math.round((amountOre * CREATOR_PROGRAM.creatorShareBps) / 10_000);
}

export function progressRatio(current: number, required: number): number {
  if (required <= 0) {
    return 1;
  }
  return Math.max(0, Math.min(1, current / required));
}

export function isBroadcasterIdentity(
  identity: string,
  ownerUserId: string,
  channelId: string,
): boolean {
  const value = identity.trim();
  if (!value) {
    return true;
  }
  if (value === `publisher-${channelId}` || value.startsWith("publisher-")) {
    return true;
  }
  return value === `viewer-user-${ownerUserId}`;
}
