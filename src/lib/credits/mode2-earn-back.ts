import { prisma } from "@/lib/db";

import {
  applyLedgerEntry,
  hasLedgerEntry,
  idempotencyKeys,
  runIdempotent,
} from "./ledger-core";
import {
  CREDIT_REASONS,
  CreditUserNotFoundError,
  MODE2_ROUNDS_PER_EARN_BACK,
} from "./types";
import type {
  CreditDbClient,
  CreditTransactionRunner,
  Mode2EarnBackResult,
} from "./types";

function toEarnBackProgress(judgedRoundsCount: number): number {
  return judgedRoundsCount % MODE2_ROUNDS_PER_EARN_BACK;
}

/**
 * Counts a distinct Mode 2 round judged by the user and grants `+1` credit on every
 * {@link MODE2_ROUNDS_PER_EARN_BACK}th round. Judging the same round twice is a no-op.
 */
export function recordMode2RoundAndEarnBack(
  userId: string,
  roundId: string,
  db: CreditTransactionRunner = prisma
): Promise<Mode2EarnBackResult> {
  const roundKey = idempotencyKeys.mode2Round(userId, roundId);

  const duplicate = async (
    tx: CreditDbClient
  ): Promise<Mode2EarnBackResult> => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { creditBalance: true, mode2JudgedRoundsCount: true },
    });
    if (!user) {
      throw new CreditUserNotFoundError(userId);
    }
    return {
      isApplied: false,
      balance: user.creditBalance,
      judgedRoundsCount: user.mode2JudgedRoundsCount,
      hasEarnedCredit: false,
      progress: toEarnBackProgress(user.mode2JudgedRoundsCount),
    };
  };

  return runIdempotent(
    db,
    userId,
    async (tx) => {
      if (await hasLedgerEntry(tx, roundKey)) {
        return duplicate(tx);
      }
      const { mode2JudgedRoundsCount: judgedRoundsCount, creditBalance } =
        await tx.user.update({
          where: { id: userId },
          data: { mode2JudgedRoundsCount: { increment: 1 } },
          select: { mode2JudgedRoundsCount: true, creditBalance: true },
        });
      // A zero-delta marker row records the judged round and guards against double counting.
      await tx.creditLedgerEntry.create({
        data: {
          userId,
          delta: 0,
          balanceAfter: creditBalance,
          reason: CREDIT_REASONS.mode2RoundJudged,
          referenceId: roundId,
          idempotencyKey: roundKey,
        },
      });

      const progress = toEarnBackProgress(judgedRoundsCount);
      const hasEarnedCredit = progress === 0;
      const balance = hasEarnedCredit
        ? await applyLedgerEntry(tx, {
            userId,
            delta: 1,
            reason: CREDIT_REASONS.mode2EarnBack,
            referenceId: roundId,
            idempotencyKey: idempotencyKeys.mode2EarnBack(
              userId,
              judgedRoundsCount
            ),
          })
        : creditBalance;

      return {
        isApplied: true,
        balance,
        judgedRoundsCount,
        hasEarnedCredit,
        progress,
      };
    },
    duplicate
  );
}
