import { z } from "zod";

export const CREDIT_PACK_IDS = ["starter-50", "main-event-120"] as const;

export type CreditPackId = (typeof CREDIT_PACK_IDS)[number];

export const CreditPackIdSchema = z.enum(CREDIT_PACK_IDS);

export type StripePriceEnvKey =
  "STRIPE_PRICE_STARTER_50" | "STRIPE_PRICE_MAIN_EVENT_120";

export type CreditPackConfig = {
  id: CreditPackId;
  name: string;
  amountCents: number;
  priceDisplay: string;
  credits: number;
  unitPriceLabel: string;
  bonusLabel: string | null;
  tagline: string;
  isFeatured: boolean;
  envPriceIdKey: StripePriceEnvKey;
};

export const CREDIT_PACKS: Record<CreditPackId, CreditPackConfig> = {
  "starter-50": {
    id: "starter-50",
    name: "Starter Brawl",
    amountCents: 500,
    priceDisplay: "$5",
    credits: 50,
    unitPriceLabel: "$0.10 / fight",
    bonusLabel: null,
    tagline: "Perfect for weekend roast nights",
    isFeatured: false,
    envPriceIdKey: "STRIPE_PRICE_STARTER_50",
  },
  "main-event-120": {
    id: "main-event-120",
    name: "Main Event",
    amountCents: 1000,
    priceDisplay: "$10",
    credits: 120,
    unitPriceLabel: "$0.08 / fight",
    bonusLabel: "20% bonus fights",
    tagline: "Best value for regular arena hosts",
    isFeatured: true,
    envPriceIdKey: "STRIPE_PRICE_MAIN_EVENT_120",
  },
};

export const CREDIT_PACK_LIST: readonly CreditPackConfig[] =
  CREDIT_PACK_IDS.map((packId) => CREDIT_PACKS[packId]);

export function isCreditPackId(value: unknown): value is CreditPackId {
  return (
    typeof value === "string" &&
    (CREDIT_PACK_IDS as readonly string[]).includes(value)
  );
}

export function getCreditPack(packId: CreditPackId): CreditPackConfig {
  return CREDIT_PACKS[packId];
}
