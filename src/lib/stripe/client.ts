import Stripe from "stripe";

import { getEnv } from "@/lib/env";

import type { CreditPackConfig } from "./packs";

type CachedStripeClient = {
  secretKey: string;
  client: Stripe;
};

let cachedClient: CachedStripeClient | null = null;

/**
 * Thrown when Stripe Checkout or webhook verification is invoked without the
 * required server credentials. Uses a class so routes map it to HTTP 503 via `instanceof`.
 */
export class StripeNotConfiguredError extends Error {
  readonly code = "STRIPE_NOT_CONFIGURED";

  constructor(message = "Stripe billing is not configured on this server.") {
    super(message);
    this.name = "StripeNotConfiguredError";
  }
}

/**
 * Lazily instantiates a Stripe SDK client from `STRIPE_SECRET_KEY`.
 */
export function getStripeClient(
  rawEnv: NodeJS.ProcessEnv = process.env
): Stripe {
  const secretKey = getEnv(rawEnv).STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new StripeNotConfiguredError(
      "STRIPE_SECRET_KEY is not configured. Set it in your environment to enable credit purchases."
    );
  }

  if (cachedClient && cachedClient.secretKey === secretKey) {
    return cachedClient.client;
  }

  const client = new Stripe(secretKey);
  if (rawEnv === process.env) {
    cachedClient = { secretKey, client };
  }
  return client;
}

/**
 * Reads the Stripe webhook signing secret or throws {@link StripeNotConfiguredError}.
 */
export function getStripeWebhookSecret(
  rawEnv: NodeJS.ProcessEnv = process.env
): string {
  const webhookSecret = getEnv(rawEnv).STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    throw new StripeNotConfiguredError(
      "STRIPE_WEBHOOK_SECRET is not configured."
    );
  }
  return webhookSecret;
}

/**
 * Uses a pre-configured Stripe Price ID when provided, otherwise falls back to
 * inline `price_data` so Test Mode works without manual Dashboard product setup.
 */
export function buildCheckoutLineItem(
  pack: CreditPackConfig,
  rawEnv: NodeJS.ProcessEnv = process.env
): Stripe.Checkout.SessionCreateParams.LineItem {
  const env = getEnv(rawEnv);
  const configuredPriceId = env[pack.envPriceIdKey];

  if (configuredPriceId) {
    return {
      price: configuredPriceId,
      quantity: 1,
    };
  }

  return {
    quantity: 1,
    price_data: {
      currency: "usd",
      unit_amount: pack.amountCents,
      product_data: {
        name: `${pack.name} — ${pack.credits} Fight Credits`,
        description: pack.tagline,
      },
    },
  };
}
