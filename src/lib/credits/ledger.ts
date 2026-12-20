import { prisma } from "@/lib/db";

import {
  grantOnce,
  hasLedgerEntry,
  idempotencyKeys,
  readBalance,
  runIdempotent,
} from "./ledger-core";
import {
  CREDIT_REASONS,
  DETECTIVE_BONUS_CREDITS,
  InsufficientCreditsError,
  MATCH_CREDIT_COST,
  SIGNUP_CREDITS,
} from "./types";
import type {
  CreditTransactionRunner,
  GrantPurchasedCreditsInput,
  LedgerResult,
} from "./types";

/** Idempotently credits the `+3` starter Fight Credits for a new user. */
export function grantSignupCredits(
  userId: string,
  db: CreditTransactionRunner = prisma
): Promise<LedgerResult> {
  return grantOnce(db, {
    userId,
    delta: SIGNUP_CREDITS,
    reason: CREDIT_REASONS.signup,
    idempotencyKey: idempotencyKeys.signup(userId),
  });
}

/**
 * Atomically spends one credit to start a Mode 1 match. Retrying for the same match never
 * charges twice. Throws {@link InsufficientCreditsError} when the balance is too low.
 */
export function spendMatchCredit(
  userId: string,
  matchId: string,
  db: CreditTransactionRunner = prisma
): Promise<LedgerResult> {
  const idempotencyKey = idempotencyKeys.matchStart(matchId);

  return runIdempotent(
    db,
    userId,
    async (tx) => {
      if (await hasLedgerEntry(tx, idempotencyKey)) {
        return { isApplied: false, balance: await readBalance(tx, userId) };
      }
      // Conditional decrement: the balance check and update are a single atomic statement.
      const { count } = await tx.user.updateMany({
        where: { id: userId, creditBalance: { gte: MATCH_CREDIT_COST } },
        data: { creditBalance: { decrement: MATCH_CREDIT_COST } },
      });
      if (count === 0) {
        const balance = await readBalance(tx, userId);
        throw new InsufficientCreditsError(userId, balance, MATCH_CREDIT_COST);
      }
      const balance = await readBalance(tx, userId);
      await tx.creditLedgerEntry.create({
        data: {
          userId,
          delta: -MATCH_CREDIT_COST,
          balanceAfter: balance,
          reason: CREDIT_REASONS.matchStart,
          referenceId: matchId,
          idempotencyKey,
        },
      });
      return { isApplied: true, balance };
    },
    async (tx) => ({ isApplied: false, balance: await readBalance(tx, userId) })
  );
}

/** Awards the one-time Model Detective bonus for a user's first perfect 3/3 guess sweep. */
export function grantDetectiveBonus(
  userId: string,
  matchId: string,
  db: CreditTransactionRunner = prisma
): Promise<LedgerResult> {
  return grantOnce(db, {
    userId,
    delta: DETECTIVE_BONUS_CREDITS,
    reason: CREDIT_REASONS.detectiveBonus,
    referenceId: matchId,
    idempotencyKey: idempotencyKeys.detectiveFirst(userId),
  });
}

/** Idempotently tops up purchased credits; keyed by the Stripe event id so retries credit once. */
export async function grantPurchasedCredits(
  { userId, credits, stripeEventId, sessionId }: GrantPurchasedCreditsInput,
  db: CreditTransactionRunner = prisma
): Promise<LedgerResult> {
  if (!Number.isInteger(credits) || credits <= 0) {
    throw new RangeError(
      `Purchased credits must be a positive integer, received ${credits}.`
    );
  }
  return grantOnce(db, {
    userId,
    delta: credits,
    reason: CREDIT_REASONS.purchase,
    referenceId: sessionId,
    idempotencyKey: idempotencyKeys.stripePurchase(stripeEventId),
  });
}
