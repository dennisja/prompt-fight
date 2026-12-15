"use client";

import type { JudgePersonaConfig } from "@/lib/arenas";
import type {
  SerializedContestant,
  SerializedMatch,
  SerializedMatchRound,
} from "@/lib/matches";
import {
  Card,
  ContestantSlot,
  isMascotId,
  ScorePaddle,
  SpeechBubble,
  type MascotId,
} from "@/ui";

import type { MatchStagePhase } from "./match-stage-reducer";

const TEXT = {
  slotLabel: (slotIndex: number) => `Slot #${slotIndex + 1}`,
  roundLabel: (roundNumber: number) => `Round ${roundNumber}`,
  slotWaiting: "Waiting behind the curtain...",
  slotThinking: "Cooking up a punchline...",
} as const;

const FALLBACK_MASCOT: MascotId = "velvet-fox";

function resolveMascotId(rawMascotId: string): MascotId {
  return isMascotId(rawMascotId) ? rawMascotId : FALLBACK_MASCOT;
}

export type MatchStageGridProps = {
  match: SerializedMatch;
  activeRound: SerializedMatchRound | null;
  animatedRoundId: string | null;
  phase: MatchStagePhase;
  judgePersona: JudgePersonaConfig;
};

/**
 * Three-column contestant showcase pairing each masked `ContestantSlot` with
 * its synchronized `SpeechBubble` delivery and Mode 1 `ScorePaddle`.
 */
export default function MatchStageGrid({
  match,
  activeRound,
  animatedRoundId,
  phase,
  judgePersona,
}: MatchStageGridProps) {
  const isMode2 = match.mode === "human_judge";

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      {match.contestants.map((contestant: SerializedContestant) => {
        const response =
          activeRound?.responses.find(
            (item) => item.contestantId === contestant.id
          ) ?? null;
        const isSlotWinner =
          response?.isRoundWinner === true ||
          (match.status === "completed" &&
            match.winnerContestantId === contestant.id);

        return (
          <div key={contestant.id} className="flex flex-col gap-3">
            <ContestantSlot
              mascotId={resolveMascotId(contestant.mascotId)}
              displayName={contestant.displayName}
              slotLabel={TEXT.slotLabel(contestant.slotIndex)}
              totalScore={contestant.totalScore}
              isWinner={isSlotWinner}
              isActive={phase === "generating"}
              unmaskedProvider={contestant.provider ?? undefined}
            />

            {response ? (
              <SpeechBubble
                content={response.content}
                speakerName={contestant.displayName}
                roundLabel={
                  activeRound
                    ? TEXT.roundLabel(activeRound.roundNumber)
                    : undefined
                }
                isWinner={response.isRoundWinner}
                isRefusalFallback={response.isRefusalFallback}
                animateReveal={animatedRoundId === activeRound?.id}
                replayKey={activeRound?.id}
                showWordCount
              />
            ) : (
              <Card
                variant="subtle"
                padding="sm"
                className="text-center text-sm text-[var(--pf-muted)]"
              >
                {phase === "generating" ? TEXT.slotThinking : TEXT.slotWaiting}
              </Card>
            )}

            {!isMode2 && response ? (
              <div className="flex flex-col items-center gap-2 pt-1">
                <ScorePaddle
                  score={response.aiScore ?? 0}
                  isRevealed={response.aiScore !== null}
                  judgeLabel={judgePersona.name}
                  size="md"
                />
                {response.aiNotes ? (
                  <p className="text-center text-xs leading-relaxed text-[var(--pf-muted)]">
                    {response.aiNotes}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
