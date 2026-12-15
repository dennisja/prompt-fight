import type { Prisma } from "@prisma/client";

export const MATCH_DETAILS_INCLUDE = {
  contestants: {
    orderBy: { slotIndex: "asc" as const },
  },
  rounds: {
    orderBy: { roundNumber: "asc" as const },
    include: {
      responses: true,
      humanJudgments: true,
    },
  },
} satisfies Prisma.MatchInclude;

export type MatchWithDetails = Prisma.MatchGetPayload<{
  include: typeof MATCH_DETAILS_INCLUDE;
}>;

export type SerializedContestant = {
  id: string;
  slotIndex: number;
  mascotId: string;
  displayName: string;
  provider: string | null;
  modelId: string | null;
  totalScore: number;
};

export type SerializedRoundResponse = {
  id: string;
  roundId: string;
  contestantId: string;
  content: string;
  wordCount: number;
  isRefusalFallback: boolean;
  aiScore: number | null;
  aiNotes: string | null;
  isRoundWinner: boolean;
  createdAt: string;
};

export type SerializedHumanJudgment = {
  id: string;
  roundId: string;
  winnerContestantId: string;
  whyTags: string[];
  comment: string | null;
  createdAt: string;
};

export type SerializedMatchRound = {
  id: string;
  roundNumber: number;
  prompt: string;
  status: string;
  judgeDecision: string | null;
  judgeSummary: string | null;
  nextPromptSuggestion: string | null;
  createdAt: string;
  responses: SerializedRoundResponse[];
  humanJudgments: SerializedHumanJudgment[];
};

export type SerializedMatch = {
  id: string;
  shareSlug: string;
  mode: string;
  arenaId: string;
  formatId: string;
  stageTheme: string;
  judgePersonaId: string;
  judgeProvider: string | null;
  judgeModelId: string | null;
  providersRevealed: boolean;
  topic: string;
  status: string;
  totalRounds: number;
  winnerContestantId: string | null;
  createdAt: string;
  updatedAt: string;
  contestants: SerializedContestant[];
  rounds: SerializedMatchRound[];
};

export type SerializeMatchOptions = {
  canRevealProviders: boolean;
};

function toIsoString(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : value;
}

/**
 * Serializes a match for client responses while enforcing the blind-play invariant:
 * contestant and judge provider/model identities are redacted until the match is
 * completed AND unmasking has been explicitly unlocked.
 */
export function serializeMatchForClient(
  match: MatchWithDetails,
  options: SerializeMatchOptions
): SerializedMatch {
  const isRevealed =
    match.status === "completed" && options.canRevealProviders === true;

  const sortedContestants = [...match.contestants].sort(
    (a, b) => a.slotIndex - b.slotIndex
  );
  const slotOrder = new Map(
    sortedContestants.map((contestant) => [contestant.id, contestant.slotIndex])
  );

  const contestants: SerializedContestant[] = sortedContestants.map(
    (contestant) => ({
      id: contestant.id,
      slotIndex: contestant.slotIndex,
      mascotId: contestant.mascotId,
      displayName: contestant.displayName,
      provider: isRevealed ? contestant.provider : null,
      modelId: isRevealed ? contestant.modelId : null,
      totalScore: contestant.totalScore,
    })
  );

  const rounds: SerializedMatchRound[] = [...match.rounds]
    .sort((a, b) => a.roundNumber - b.roundNumber)
    .map((round) => ({
      id: round.id,
      roundNumber: round.roundNumber,
      prompt: round.prompt,
      status: round.status,
      judgeDecision: round.judgeDecision,
      judgeSummary: round.judgeSummary,
      nextPromptSuggestion: round.nextPromptSuggestion,
      createdAt: toIsoString(round.createdAt),
      responses: [...round.responses]
        .sort(
          (a, b) =>
            (slotOrder.get(a.contestantId) ?? 0) -
            (slotOrder.get(b.contestantId) ?? 0)
        )
        .map((response) => ({
          id: response.id,
          roundId: response.roundId,
          contestantId: response.contestantId,
          content: response.content,
          wordCount: response.wordCount,
          isRefusalFallback: response.isRefusalFallback,
          aiScore: response.aiScore,
          aiNotes: response.aiNotes,
          isRoundWinner: response.isRoundWinner,
          createdAt: toIsoString(response.createdAt),
        })),
      humanJudgments: round.humanJudgments.map((judgment) => ({
        id: judgment.id,
        roundId: judgment.roundId,
        winnerContestantId: judgment.winnerContestantId,
        whyTags: [...judgment.whyTags],
        comment: judgment.comment,
        createdAt: toIsoString(judgment.createdAt),
      })),
    }));

  return {
    id: match.id,
    shareSlug: match.shareSlug,
    mode: match.mode,
    arenaId: match.arenaId,
    formatId: match.formatId,
    stageTheme: match.stageTheme,
    judgePersonaId: match.judgePersonaId,
    judgeProvider: isRevealed ? match.judgeProvider : null,
    judgeModelId: isRevealed ? match.judgeModelId : null,
    providersRevealed: isRevealed,
    topic: match.topic,
    status: match.status,
    totalRounds: match.totalRounds,
    winnerContestantId: match.winnerContestantId,
    createdAt: toIsoString(match.createdAt),
    updatedAt: toIsoString(match.updatedAt),
    contestants,
    rounds,
  };
}
