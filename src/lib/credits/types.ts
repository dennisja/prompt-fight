import type { Prisma, PrismaClient } from "@prisma/client";

/** Starter Fight Credits granted once when a user signs up. */
export const SIGNUP_CREDITS = 3;

/** Fight Credits consumed when starting a Mode 1 (autonomous) match. */
export const MATCH_CREDIT_COST = 1;

/** Number of distinct Mode 2 rounds a user must judge to earn one credit back. */
export const MODE2_ROUNDS_PER_EARN_BACK = 3;

/** Credits awarded for a user's first perfect "Guess Which Model Is Which" sweep. */
export const DETECTIVE_BONUS_CREDITS = 1;

export const CREDIT_REASONS = {
  signup: "signup_bonus",
  matchStart: "match_start",
  mode2RoundJudged: "mode2_round_judged",
  mode2EarnBack: "mode2_earn_back",
  detectiveBonus: "detective_bonus",
  purchase: "stripe_purchase",
} as const;

export type CreditReason = (typeof CREDIT_REASONS)[keyof typeof CREDIT_REASONS];

/** Anything that can run ledger queries: the root client or an interactive transaction client. */
export type CreditDbClient = PrismaClient | Prisma.TransactionClient;

/** Root client capable of opening interactive transactions. */
export type CreditTransactionRunner = Pick<PrismaClient, "$transaction">;

export type LedgerResult = {
  /** `false` when the operation was a duplicate and nothing changed. */
  isApplied: boolean;
  /** The user's credit balance after the operation (unchanged on duplicates). */
  balance: number;
};

export type Mode2EarnBackResult = LedgerResult & {
  /** Total distinct Mode 2 rounds the user has judged. */
  judgedRoundsCount: number;
  /** Whether this call crossed a threshold and granted a free credit. */
  hasEarnedCredit: boolean;
  /** Progress towards the next earn-back, from `0` to `MODE2_ROUNDS_PER_EARN_BACK - 1`. */
  progress: number;
};

export type GrantPurchasedCreditsInput = {
  userId: string;
  credits: number;
  stripeEventId: string;
  sessionId: string;
};

/**
 * Thrown when a user tries to spend credits they do not have.
 * A class is used so callers (API routes) can map it to HTTP 402 via `instanceof`.
 */
export class InsufficientCreditsError extends Error {
  readonly code = "INSUFFICIENT_CREDITS";

  constructor(
    readonly userId: string,
    readonly balance: number,
    readonly required: number
  ) {
    super(`User ${userId} has ${balance} credit(s) but needs ${required}.`);
    this.name = "InsufficientCreditsError";
  }
}

/** Thrown when a ledger operation targets a user that does not exist. */
export class CreditUserNotFoundError extends Error {
  readonly code = "CREDIT_USER_NOT_FOUND";

  constructor(readonly userId: string) {
    super(`User ${userId} was not found.`);
    this.name = "CreditUserNotFoundError";
  }
}
