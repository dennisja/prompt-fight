import { CreditUserNotFoundError } from "./types";
import type {
  CreditDbClient,
  CreditReason,
  CreditTransactionRunner,
  LedgerResult,
} from "./types";

export type LedgerEntryInput = {
  userId: string;
  delta: number;
  reason: CreditReason;
  idempotencyKey: string;
  referenceId?: string;
};

const UNIQUE_VIOLATION_CODE = "P2002";
const RECORD_NOT_FOUND_CODE = "P2025";

export const idempotencyKeys = {
  signup: (userId: string) => `signup:${userId}`,
  matchStart: (matchId: string) => `match_start:${matchId}`,
  mode2Round: (userId: string, roundId: string) =>
    `mode2_round:${userId}:${roundId}`,
  mode2EarnBack: (userId: string, judgedRoundsCount: number) =>
    `mode2_earn_back:${userId}:${judgedRoundsCount}`,
  detectiveFirst: (userId: string) => `detective_first:${userId}`,
  stripePurchase: (stripeEventId: string) => `stripe:${stripeEventId}`,
};

function hasPrismaCode(error: unknown, code: string): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === code
  );
}

export async function readBalance(
  db: CreditDbClient,
  userId: string
): Promise<number> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { creditBalance: true },
  });
  if (!user) {
    throw new CreditUserNotFoundError(userId);
  }
  return user.creditBalance;
}

export async function hasLedgerEntry(
  db: CreditDbClient,
  idempotencyKey: string
): Promise<boolean> {
  const entry = await db.creditLedgerEntry.findUnique({
    where: { idempotencyKey },
    select: { id: true },
  });
  return entry !== null;
}

/** Adjusts the balance and writes the matching ledger row. Must run inside a transaction. */
export async function applyLedgerEntry(
  tx: CreditDbClient,
  input: LedgerEntryInput
): Promise<number> {
  const { creditBalance } = await tx.user.update({
    where: { id: input.userId },
    data: { creditBalance: { increment: input.delta } },
    select: { creditBalance: true },
  });
  await tx.creditLedgerEntry.create({
    data: {
      userId: input.userId,
      delta: input.delta,
      balanceAfter: creditBalance,
      reason: input.reason,
      referenceId: input.referenceId ?? null,
      idempotencyKey: input.idempotencyKey,
    },
  });
  return creditBalance;
}

/**
 * Runs `operation` in an interactive transaction. A concurrent duplicate that slips past the
 * pre-check trips the unique `idempotencyKey` index, rolls back, and resolves as a no-op.
 */
export async function runIdempotent<TResult extends LedgerResult>(
  db: CreditTransactionRunner,
  userId: string,
  operation: (tx: CreditDbClient) => Promise<TResult>,
  onDuplicate: (tx: CreditDbClient) => Promise<TResult>
): Promise<TResult> {
  try {
    return await db.$transaction((tx) => operation(tx));
  } catch (error) {
    if (hasPrismaCode(error, UNIQUE_VIOLATION_CODE)) {
      return db.$transaction((tx) => onDuplicate(tx));
    }
    if (hasPrismaCode(error, RECORD_NOT_FOUND_CODE)) {
      throw new CreditUserNotFoundError(userId);
    }
    throw error;
  }
}

export async function grantOnce(
  db: CreditTransactionRunner,
  entry: LedgerEntryInput
): Promise<LedgerResult> {
  const duplicate = async (tx: CreditDbClient): Promise<LedgerResult> => ({
    isApplied: false,
    balance: await readBalance(tx, entry.userId),
  });

  return runIdempotent(
    db,
    entry.userId,
    async (tx) => {
      if (await hasLedgerEntry(tx, entry.idempotencyKey)) {
        return duplicate(tx);
      }
      return { isApplied: true, balance: await applyLedgerEntry(tx, entry) };
    },
    duplicate
  );
}
