export type PlanId = "p720" | "p1080" | "p4k";
export type BillingInterval = "month" | "year";

export type PlanDefinition = {
  id: PlanId;
  name: string;
  description: string;
  maxHeight: number;
  ads: boolean;
  monthlyOre: number;
  yearlyOre: number;
  features: string[];
};

export const PLANS: PlanDefinition[] = [
  {
    id: "p720",
    name: "720p med reklam",
    description: "HD-kvalitet med en kort reklam före filmen.",
    maxHeight: 720,
    ads: true,
    monthlyOre: 2900,
    yearlyOre: 10000,
    features: ["Upp till 720p", "Reklam före uppspelning", "Avsluta när du vill"],
  },
  {
    id: "p1080",
    name: "1080p reklamfritt",
    description: "Full HD utan reklamavbrott.",
    maxHeight: 1080,
    ads: false,
    monthlyOre: 7900,
    yearlyOre: 30000,
    features: ["Upp till 1080p", "Ingen reklam", "Avsluta när du vill"],
  },
  {
    id: "p4k",
    name: "4K reklamfritt",
    description: "Bästa bildkvaliteten utan reklam.",
    maxHeight: 2160,
    ads: false,
    monthlyOre: 13000,
    yearlyOre: 50000,
    features: ["Upp till 4K", "Ingen reklam", "Avsluta när du vill"],
  },
];

export function getPlan(planId: string | null | undefined): PlanDefinition | null {
  return PLANS.find((plan) => plan.id === planId) ?? null;
}

export function isPlanId(value: string): value is PlanId {
  return PLANS.some((plan) => plan.id === value);
}

export function isBillingInterval(value: string): value is BillingInterval {
  return value === "month" || value === "year";
}

export function lookupKey(planId: PlanId, interval: BillingInterval): string {
  return `irlgamers_${planId}_${interval}`;
}

export function priceOre(plan: PlanDefinition, interval: BillingInterval): number {
  return interval === "year" ? plan.yearlyOre : plan.monthlyOre;
}

export function formatSek(ore: number): string {
  return `${Math.round(ore / 100)} kr`;
}

export function yearlySavingsOre(plan: PlanDefinition): number {
  return plan.monthlyOre * 12 - plan.yearlyOre;
}

export function planFromLookupKey(key: string | null | undefined): {
  planId: PlanId;
  interval: BillingInterval;
} | null {
  if (!key) {
    return null;
  }
  for (const plan of PLANS) {
    if (key === lookupKey(plan.id, "month")) {
      return { planId: plan.id, interval: "month" };
    }
    if (key === lookupKey(plan.id, "year")) {
      return { planId: plan.id, interval: "year" };
    }
  }
  return null;
}
