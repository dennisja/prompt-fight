import type {
  AiProviderId,
  ContestantParticipant,
  ContestantSlotIndex,
  PriorRoundTranscript,
} from "@/lib/ai";
import type { ArenaFormatConfig, MascotId } from "@/lib/arenas";

import type { MatchWithDetails } from "./serializer";

export function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

export function buildRoundPrompt(
  topic: string,
  format: ArenaFormatConfig,
  rounds: MatchWithDetails["rounds"],
  nextRoundNumber: number
): string {
  if (nextRoundNumber === 1 || rounds.length === 0) {
    return topic;
  }

  const previousRound = rounds[rounds.length - 1];
  if (
    previousRound?.judgeDecision === "new_prompt" &&
    previousRound.nextPromptSuggestion
  ) {
    return previousRound.nextPromptSuggestion;
  }

  const curveballIndex =
    (nextRoundNumber - 2) % format.escalationCurveballs.length;
  const curveball = format.escalationCurveballs[curveballIndex];
  return curveball ? `${topic} — Escalation: ${curveball}` : topic;
}

export function buildPriorRoundsTranscript(
  match: MatchWithDetails
): PriorRoundTranscript[] {
  const nameByContestantId = new Map(
    match.contestants.map((contestant) => [
      contestant.id,
      contestant.displayName,
    ])
  );

  return match.rounds.map((round) => ({
    roundNumber: round.roundNumber,
    prompt: round.prompt,
    entries: round.responses.map((response) => ({
      displayName:
        nameByContestantId.get(response.contestantId) ?? "Contestant",
      content: response.content,
      isRoundWinner: response.isRoundWinner,
    })),
  }));
}

export function determineMatchWinnerId(
  contestants: ReadonlyArray<{
    id: string;
    slotIndex: number;
    totalScore: number;
  }>
): string | null {
  const sorted = [...contestants].sort(
    (a, b) => b.totalScore - a.totalScore || a.slotIndex - b.slotIndex
  );
  return sorted[0]?.id ?? null;
}

export function toContestantParticipants(
  match: MatchWithDetails
): ContestantParticipant[] {
  return [...match.contestants]
    .sort((a, b) => a.slotIndex - b.slotIndex)
    .map((contestant) => ({
      contestantId: contestant.id,
      slotIndex: contestant.slotIndex as ContestantSlotIndex,
      mascotId: contestant.mascotId as MascotId,
      displayName: contestant.displayName,
      provider: contestant.provider as AiProviderId,
      modelId: contestant.modelId,
    }));
}
