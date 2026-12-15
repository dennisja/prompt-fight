import type { PrismaClient } from "@prisma/client";
import type Stripe from "stripe";
import { z } from "zod";

import { grantPurchasedCredits } from "@/lib/credits";
import { prisma } from "@/lib/db";
import { asTransactionRunner } from "@/lib/matches";

import { CreditPackIdSchema, getCreditPack, type CreditPackId } from "./packs";

const STRIPE_WEBHOOK_PROVIDER = "stripe";
const UNIQUE_VIOLATION_CODE = "P2002";

const CheckoutSessionMetadataSchema = z.object({
  userId: z.string().trim().min(1, "Missing userId in Stripe metadata."),
  packId: CreditPackIdSchema,
  credits: z.coerce
    .number()
    .int("Stripe metadata credits must be an integer.")
    .positive("Stripe metadata credits must be positive."),
});

export type StripeWebhookDbClient = Pick<PrismaClient, "$transaction">;

export type StripeWebhookProcessResult =
  | {
      status: "processed";
      eventId: string;
      userId: string;
      packId: CreditPackId;
      credits: number;
      balance: number;
    }
  | {
      status: "duplicate";
      eventId: string;
    }
  | {
      status: "ignored";
      eventId: string;
      reason: string;
    };

/**
 * Thrown when a paid `checkout.session.completed` event carries invalid or
 * tampered metadata that does not match a known credit pack.
 */
export class StripeWebhookMetadataError extends Error {
  readonly code = "STRIPE_WEBHOOK_METADATA_INVALID";

  constructor(message: string) {
    super(message);
    this.name = "StripeWebhookMetadataError";
  }
}

function isPrismaUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === UNIQUE_VIOLATION_CODE
  );
}

/**
 * Processes a verified Stripe webhook event. Handles `checkout.session.completed`
 * atomically with `ProcessedWebhookEvent` and `grantPurchasedCredits` so duplicate
 * or concurrent deliveries credit the user only once.
 */
export async function processStripeWebhookEvent(
  event: Stripe.Event,
  db: StripeWebhookDbClient = prisma
): Promise<StripeWebhookProcessResult> {
  if (event.type !== "checkout.session.completed") {
    return {
      status: "ignored",
      eventId: event.id,
      reason: `unhandled_event:${event.type}`,
    };
  }

  const session = event.data.object as Stripe.Checkout.Session;
  if (session.payment_status !== "paid") {
    return {
      status: "ignored",
      eventId: event.id,
      reason: `payment_status:${session.payment_status}`,
    };
  }

  const parsedMetadata = CheckoutSessionMetadataSchema.safeParse(
    session.metadata
  );
  if (!parsedMetadata.success) {
    const issueMessage =
      parsedMetadata.error.issues[0]?.message ??
      "Invalid Stripe session metadata.";
    throw new StripeWebhookMetadataError(issueMessage);
  }

  const { userId, packId, credits } = parsedMetadata.data;
  const pack = getCreditPack(packId);
  if (credits !== pack.credits) {
    throw new StripeWebhookMetadataError(
      `Stripe metadata credits (${credits}) do not match pack "${packId}" (${pack.credits}).`
    );
  }

  try {
    return await db.$transaction(async (tx) => {
      const existingEvent = await tx.processedWebhookEvent.findUnique({
        where: { externalEventId: event.id },
        select: { id: true },
      });
      if (existingEvent) {
        return {
          status: "duplicate" as const,
          eventId: event.id,
        };
      }

      await tx.processedWebhookEvent.create({
        data: {
          provider: STRIPE_WEBHOOK_PROVIDER,
          externalEventId: event.id,
        },
      });

      const ledgerResult = await grantPurchasedCredits(
        {
          userId,
          credits: pack.credits,
          stripeEventId: event.id,
          sessionId: session.id,
        },
        asTransactionRunner(tx)
      );

      if (!ledgerResult.isApplied) {
        return {
          status: "duplicate" as const,
          eventId: event.id,
        };
      }

      return {
        status: "processed" as const,
        eventId: event.id,
        userId,
        packId,
        credits: pack.credits,
        balance: ledgerResult.balance,
      };
    });
  } catch (error) {
    // Concurrent deliveries can race past the pre-check and trip the unique index on externalEventId.
    if (isPrismaUniqueViolation(error)) {
      return {
        status: "duplicate",
        eventId: event.id,
      };
    }
    throw error;
  }
}
