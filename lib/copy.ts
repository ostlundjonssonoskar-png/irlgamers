export function liveChannelSummary(count: number): string {
  if (count === 0) {
    return "Ingen sänder just nu.";
  }
  if (count === 1) {
    return "1 kanal sänder live.";
  }
  return `${count} kanaler sänder live.`;
}

export function viewerLabel(count: number): string {
  return `${count} tittare`;
}

export function followerLabel(count: number): string {
  return `${count} följare`;
}
