import type { Prisma, PrismaClient } from "@prisma/client";

import type { AiProviderId } from "@/lib/ai";
import { grantDetectiveBonus } from "@/lib/credits";
import { prisma } from "@/lib/db";

import {
  MatchConflictError,
  MatchNotFoundError,
  MatchValidationError,
} from "./errors";
import {
  buildGuessBreakdown,
  parseStoredGuesses,
  SubmitModelGuessSchema,
  toProviderId,
  validateContestantGuessMapping,
  type ContestantUnmaskBreakdown,
  type SubmitModelGuessInput,
} from "./guess-helpers";
import {
  MATCH_DETAILS_INCLUDE,
  serializeMatchForClient,
  type SerializedMatch,
} from "./serializer";
import { asTransactionRunner } from "./service";

export {
  SubmitModelGuessSchema,
  type ContestantUnmaskBreakdown,
  type SubmitModelGuessInput,
};

export type RevealedJudgeIdentity = {
  judgeProvider: AiProviderId;
  judgeModelId: string | null;
};

export type DetectiveBonusResult = { awarded: boolean; balance?: number };

export type SubmitModelGuessesResult = {
  matchId: string;
  isSkipped: boolean;
  alreadyGuessed: boolean;
  correctCount: number;
  totalCount: number;
  breakdown: ContestantUnmaskBreakdown[];
  judge: RevealedJudgeIdentity;
  detectiveBonus: DetectiveBonusResult;
  match: SerializedMatch;
};

export type SubmitModelGuessesParams = {
  matchId: string;
  userId?: string | null;
  guesserKey: string;
  input: unknown;
};

export type ModelGuessDbClient = Pick<
  PrismaClient,
  "match" | "modelGuess" | "$transaction"
>;

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

/**
 * Validates and persists a player's or replay viewer's "Guess Which Model Is Which"
 * submission, grants the one-time `+1` Model Detective bonus credit on a logged-in
 * user's first 3/3 sweep, and returns the unmasked match + judge identities.
 */
export async function submitModelGuesses(
  { matchId, userId = null, guesserKey, input }: SubmitModelGuessesParams,
  db: ModelGuessDbClient = prisma
): Promise<SubmitModelGuessesResult> {
  const parsed = SubmitModelGuessSchema.safeParse(input);
  if (!parsed.success) {
    throw new MatchValidationError(
      parsed.error.issues[0]?.message ?? "Invalid model guess payload.",
      parsed.error.issues
    );
  }
  const trimmedKey = guesserKey.trim();
  if (trimmedKey.length === 0) {
    throw new MatchValidationError("Guesser identity is required.");
  }

  return db.$transaction(async (tx: Prisma.TransactionClient) => {
    const match = await tx.match.findUnique({
      where: { id: matchId },
      include: MATCH_DETAILS_INCLUDE,
    });
    if (!match) throw new MatchNotFoundError();
    // Blind-play invariant: never reveal providers until the final round is locked.
    if (match.status !== "completed") {
      throw new MatchConflictError(
        "Model identities stay masked until the match is completed."
      );
    }

    const revealedMatch = serializeMatchForClient(match, {
      canRevealProviders: true,
    });
    const judge: RevealedJudgeIdentity = {
      judgeProvider: toProviderId(match.judgeProvider),
      judgeModelId: match.judgeModelId,
    };
    const totalCount = match.contestants.length;

    const toStoredResult = (stored: {
      guessesJson: unknown;
      correctCount: number;
      totalCount: number;
    }): SubmitModelGuessesResult => ({
      matchId: match.id,
      isSkipped: false,
      alreadyGuessed: true,
      correctCount: stored.correctCount,
      totalCount: stored.totalCount,
      breakdown: buildGuessBreakdown(
        match.contestants,
        parseStoredGuesses(stored.guessesJson)
      ).breakdown,
      judge,
      detectiveBonus: { awarded: false },
      match: revealedMatch,
    });

    if (parsed.data.isSkipped) {
      return {
        matchId: match.id,
        isSkipped: true,
        alreadyGuessed: false,
        correctCount: 0,
        totalCount,
        breakdown: buildGuessBreakdown(match.contestants, null).breakdown,
        judge,
        detectiveBonus: { awarded: false },
        match: revealedMatch,
      };
    }

    const lookupWhere = {
      matchId_guesserKey: { matchId: match.id, guesserKey: trimmedKey },
    };
    const existing = await tx.modelGuess.findUnique({ where: lookupWhere });
    if (existing) return toStoredResult(existing);

    const normalized = validateContestantGuessMapping(
      match.contestants,
      parsed.data.guesses
    );
    const { breakdown, correctCount } = buildGuessBreakdown(
      match.contestants,
      normalized
    );

    try {
      await tx.modelGuess.create({
        data: {
          matchId: match.id,
          guesserKey: trimmedKey,
          userId: userId ?? null,
          guessesJson: normalized,
          correctCount,
          totalCount,
        },
      });
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error;
      const raced = await tx.modelGuess.findUnique({ where: lookupWhere });
      if (!raced) throw error;
      return toStoredResult(raced);
    }

    let detectiveBonus: DetectiveBonusResult = { awarded: false };
    if (userId && totalCount > 0 && correctCount === totalCount) {
      const bonus = await grantDetectiveBonus(
        userId,
        match.id,
        asTransactionRunner(tx)
      );
      detectiveBonus = { awarded: bonus.isApplied, balance: bonus.balance };
    }

    return {
      matchId: match.id,
      isSkipped: false,
      alreadyGuessed: false,
      correctCount,
      totalCount,
      breakdown,
      judge,
      detectiveBonus,
      match: revealedMatch,
    };
  });
}
