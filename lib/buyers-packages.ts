export type BuyersPackage = {
  id: string;
  buyers: number;
  priceOre: number;
};

// Prices sit close to Twitch Bits in SEK, rounded to whole kronor.
export const BUYERS_PACKAGES: BuyersPackage[] = [
  { id: "b100", buyers: 100, priceOre: 1500 },
  { id: "b500", buyers: 500, priceOre: 7500 },
  { id: "b1500", buyers: 1500, priceOre: 20900 },
  { id: "b5000", buyers: 5000, priceOre: 67900 },
  { id: "b10000", buyers: 10000, priceOre: 132900 },
  { id: "b25000", buyers: 25000, priceOre: 323900 },
];

export function getBuyersPackage(id: string | null | undefined): BuyersPackage | null {
  return BUYERS_PACKAGES.find((pack) => pack.id === id) ?? null;
}

export function formatBuyersPrice(ore: number): string {
  return `${Math.round(ore / 100)} kr`;
}

export function buyersLabel(count: number): string {
  return `${count} Buyers`;
}
