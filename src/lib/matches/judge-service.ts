import { recordMode2RoundAndEarnBack } from "@/lib/credits";
import type { Mode2EarnBackResult } from "@/lib/credits/types";
import { prisma } from "@/lib/db";

import {
  MatchConflictError,
  MatchNotFoundError,
  MatchValidationError,
} from "./errors";
import { determineMatchWinnerId, roundOneDecimal } from "./round-helpers";
import { SubmitHumanJudgmentSchema } from "./schemas";
import {
  MATCH_DETAILS_INCLUDE,
  serializeMatchForClient,
  type SerializedMatch,
} from "./serializer";
import { asTransactionRunner, type MatchDbClient } from "./service";

export const HUMAN_JUDGE_WIN_POINTS = 1;

export type SubmitHumanJudgmentDeps = {
  db?: MatchDbClient;
};

export type SubmitHumanJudgmentResult = {
  match: SerializedMatch;
  earnBack: Mode2EarnBackResult;
};

/**
 * Persists a Mode 2 human judgment (`whyTags`, optional comment & next prompt
 * override), updates contestant scores and match completion state, and records
 * Mode 2 earn-back progress (+1 credit every 3 judged rounds) atomically.
 */
export async function submitHumanJudgment(
  userId: string,
  matchId: string,
  rawInput: unknown,
  deps: SubmitHumanJudgmentDeps = {}
): Promise<SubmitHumanJudgmentResult> {
  const parsed = SubmitHumanJudgmentSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new MatchValidationError(
      parsed.error.issues[0]?.message ?? "Invalid human judgment payload.",
      parsed.error.issues
    );
  }

  const input = parsed.data;
  const db = deps.db ?? prisma;
  const match = await db.match.findUnique({
    where: { id: matchId },
    include: MATCH_DETAILS_INCLUDE,
  });

  if (!match || match.creatorId !== userId) {
    throw new MatchNotFoundError();
  }
  if (match.mode !== "human_judge") {
    throw new MatchConflictError(
      "Human judgment is only supported for Mode 2 (human_judge) matches."
    );
  }
  if (match.status !== "in_progress") {
    throw new MatchConflictError("Match is already completed.");
  }

  const targetRound = input.roundId
    ? match.rounds.find((round) => round.id === input.roundId)
    : match.rounds.find((round) => round.status === "awaiting_human_judge");

  if (!targetRound || targetRound.status !== "awaiting_human_judge") {
    throw new MatchConflictError("No round is awaiting human judgment.");
  }

  const winningContestant = match.contestants.find(
    (contestant) => contestant.id === input.winnerContestantId
  );
  if (!winningContestant) {
    throw new MatchValidationError(
      "Selected winner does not belong to this match."
    );
  }

  const isFinalRound = targetRound.roundNumber === match.totalRounds;
  const updatedTotals = match.contestants.map((contestant) => ({
    id: contestant.id,
    slotIndex: contestant.slotIndex,
    totalScore:
      contestant.id === winningContestant.id
        ? roundOneDecimal(contestant.totalScore + HUMAN_JUDGE_WIN_POINTS)
        : contestant.totalScore,
  }));

  const { updatedMatch, earnBack } = await db.$transaction(async (tx) => {
    await tx.humanJudgment.create({
      data: {
        roundId: targetRound.id,
        judgeUserId: userId,
        winnerContestantId: winningContestant.id,
        whyTags: input.whyTags,
        comment: input.comment ?? null,
      },
    });

    await tx.roundResponse.updateMany({
      where: {
        roundId: targetRound.id,
        contestantId: winningContestant.id,
      },
      data: { isRoundWinner: true },
    });

    await tx.matchContestant.update({
      where: { id: winningContestant.id },
      data: {
        totalScore: roundOneDecimal(
          winningContestant.totalScore + HUMAN_JUDGE_WIN_POINTS
        ),
      },
    });

    await tx.matchRound.update({
      where: { id: targetRound.id },
      data: {
        status: "completed",
        judgeDecision: input.nextPromptOverride
          ? "new_prompt"
          : "continue_topic",
        nextPromptSuggestion: input.nextPromptOverride ?? null,
        judgeSummary: input.comment ?? null,
      },
    });

    const earnBackResult = await recordMode2RoundAndEarnBack(
      userId,
      targetRound.id,
      asTransactionRunner(tx)
    );

    if (isFinalRound) {
      await tx.match.update({
        where: { id: match.id },
        data: {
          status: "completed",
          winnerContestantId: determineMatchWinnerId(updatedTotals),
        },
      });
    }

    const refreshed = await tx.match.findUniqueOrThrow({
      where: { id: match.id },
      include: MATCH_DETAILS_INCLUDE,
    });

    return { updatedMatch: refreshed, earnBack: earnBackResult };
  });

  return {
    match: serializeMatchForClient(updatedMatch, { canRevealProviders: false }),
    earnBack,
  };
}
