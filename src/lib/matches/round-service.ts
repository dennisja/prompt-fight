import {
  getAiProvider,
  runAiJudgeForRound,
  runContestantsForRound,
  type AiProviderId,
  type RunAiJudgeInput,
  type RunContestantsInput,
} from "@/lib/ai";
import {
  getArenaFormat,
  getJudgePersona,
  type FormatId,
  type JudgePersonaId,
} from "@/lib/arenas";
import { prisma } from "@/lib/db";

import { MatchConflictError, MatchNotFoundError } from "./errors";
import {
  buildPriorRoundsTranscript,
  buildRoundPrompt,
  determineMatchWinnerId,
  roundOneDecimal,
  toContestantParticipants,
} from "./round-helpers";
import {
  MATCH_DETAILS_INCLUDE,
  serializeMatchForClient,
  type MatchWithDetails,
  type SerializedMatch,
  type SerializedMatchRound,
} from "./serializer";
import type { MatchDbClient } from "./service";

export type ExecuteRoundDeps = {
  db?: MatchDbClient;
  isMockMode?: boolean;
  rng?: () => number;
  runContestants?: typeof runContestantsForRound;
  runAiJudge?: typeof runAiJudgeForRound;
};

export type ExecuteRoundResult = {
  match: SerializedMatch;
  round: SerializedMatchRound;
};

function serializeRoundResult(
  updatedMatch: MatchWithDetails
): ExecuteRoundResult {
  const serialized = serializeMatchForClient(updatedMatch, {
    canRevealProviders: false,
  });
  const createdRound = serialized.rounds[serialized.rounds.length - 1];
  if (!createdRound) {
    throw new Error("Created round was missing after persistence.");
  }
  return { match: serialized, round: createdRound };
}

/**
 * Runs the next round for an active match: generates all 3 contestant deliveries
 * concurrently, and either runs the cross-provider AI Judge (Mode 1) or pauses
 * in `awaiting_human_judge` state (Mode 2).
 */
export async function executeNextRound(
  userId: string,
  matchId: string,
  deps: ExecuteRoundDeps = {}
): Promise<ExecuteRoundResult> {
  const db = deps.db ?? prisma;
  const match = await db.match.findUnique({
    where: { id: matchId },
    include: MATCH_DETAILS_INCLUDE,
  });

  if (!match || match.creatorId !== userId) {
    throw new MatchNotFoundError();
  }
  if (match.status !== "in_progress") {
    throw new MatchConflictError("Match is already completed.");
  }
  if (match.rounds.some((round) => round.status === "awaiting_human_judge")) {
    throw new MatchConflictError(
      "Current round is awaiting human judgment before the next round can start."
    );
  }

  const nextRoundNumber = match.rounds.length + 1;
  if (nextRoundNumber > match.totalRounds) {
    throw new MatchConflictError(
      "All rounds for this match have already been executed."
    );
  }

  const format = getArenaFormat(match.formatId as FormatId);
  const prompt = buildRoundPrompt(
    match.topic,
    format,
    match.rounds,
    nextRoundNumber
  );
  const participants = toContestantParticipants(match);
  const contestantsInput: RunContestantsInput = {
    format,
    topic: match.topic,
    roundNumber: nextRoundNumber,
    totalRounds: match.totalRounds,
    prompt,
    contestants: participants,
    priorRounds: buildPriorRoundsTranscript(match),
    ...(deps.isMockMode !== undefined ? { isMockMode: deps.isMockMode } : {}),
  };

  const contestantOutputs = await (
    deps.runContestants ?? runContestantsForRound
  )(contestantsInput);

  if (match.mode === "human_judge") {
    const updatedMatch = await db.$transaction(async (tx) => {
      await tx.matchRound.create({
        data: {
          matchId: match.id,
          roundNumber: nextRoundNumber,
          prompt,
          status: "awaiting_human_judge",
          responses: {
            create: contestantOutputs.map((output) => ({
              contestantId: output.contestantId,
              content: output.content,
              wordCount: output.wordCount,
              isRefusalFallback: output.isRefusalFallback,
            })),
          },
        },
      });

      return tx.match.findUniqueOrThrow({
        where: { id: match.id },
        include: MATCH_DETAILS_INCLUDE,
      });
    });

    return serializeRoundResult(updatedMatch);
  }

  const nameByContestantId = new Map(
    participants.map((p) => [p.contestantId, p.displayName])
  );
  const judgeProvider = match.judgeProvider as AiProviderId;
  const judgeInput: RunAiJudgeInput = {
    format,
    judgePersona: getJudgePersona(match.judgePersonaId as JudgePersonaId),
    judgeProvider,
    judgeModelId:
      match.judgeModelId ?? getAiProvider(judgeProvider).defaultModelId,
    roundNumber: nextRoundNumber,
    totalRounds: match.totalRounds,
    prompt,
    responses: contestantOutputs.map((output) => ({
      contestantId: output.contestantId,
      displayName: nameByContestantId.get(output.contestantId) ?? "Contestant",
      content: output.content,
      isRefusalFallback: output.isRefusalFallback,
    })),
    ...(deps.rng ? { rng: deps.rng } : {}),
    ...(deps.isMockMode !== undefined ? { isMockMode: deps.isMockMode } : {}),
  };

  const judgeResult = await (deps.runAiJudge ?? runAiJudgeForRound)(judgeInput);
  const evaluationByContestantId = new Map(
    judgeResult.evaluations.map((evaluation) => [
      evaluation.contestantId,
      evaluation,
    ])
  );

  const isFinalRound = nextRoundNumber === match.totalRounds;
  const updatedTotals = match.contestants.map((contestant) => ({
    id: contestant.id,
    slotIndex: contestant.slotIndex,
    totalScore: roundOneDecimal(
      contestant.totalScore +
        (evaluationByContestantId.get(contestant.id)?.score ?? 0)
    ),
  }));

  const updatedMatch = await db.$transaction(async (tx) => {
    await tx.matchRound.create({
      data: {
        matchId: match.id,
        roundNumber: nextRoundNumber,
        prompt,
        status: "completed",
        judgeDecision: judgeResult.decision,
        judgeSummary: judgeResult.judgeSummary,
        nextPromptSuggestion: judgeResult.nextPromptSuggestion ?? null,
        responses: {
          create: contestantOutputs.map((output) => {
            const evaluation = evaluationByContestantId.get(
              output.contestantId
            );
            return {
              contestantId: output.contestantId,
              content: output.content,
              wordCount: output.wordCount,
              isRefusalFallback: output.isRefusalFallback,
              aiScore: evaluation?.score ?? null,
              aiNotes: evaluation?.note ?? null,
              isRoundWinner: evaluation?.isRoundWinner ?? false,
            };
          }),
        },
      },
    });

    await Promise.all(
      updatedTotals.map((contestant) =>
        tx.matchContestant.update({
          where: { id: contestant.id },
          data: { totalScore: contestant.totalScore },
        })
      )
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

    return tx.match.findUniqueOrThrow({
      where: { id: match.id },
      include: MATCH_DETAILS_INCLUDE,
    });
  });

  return serializeRoundResult(updatedMatch);
}
