"use client";

import type {
  SerializedContestant,
  SerializedHumanJudgment,
  SerializedMatchRound,
} from "@/lib/matches";
import {
  Badge,
  Button,
  Card,
  isReactionStampId,
  ReactionStamp,
  type ReactionStampId,
} from "@/ui";
import { Crown, Play } from "@/ui/icons";

import EarnBackMeter from "./earn-back-meter";
import type { EarnBackGrantNotice } from "./match-stage-reducer";

const TEXT = {
  sectionLabel: "Human Judge Round Summary",
  verdictHeading: (roundNumber: number, winnerName: string) =>
    `Round ${roundNumber} Winner: ${winnerName}`,
  startNextRound: (roundNumber: number) => `Start Round ${roundNumber}`,
  generatingLabel: "Generating round...",
} as const;

export type HumanVerdictSummaryProps = {
  round: SerializedMatchRound;
  judgment: SerializedHumanJudgment;
  winnerContestant: SerializedContestant | null;
  mode2JudgedRoundsCount: number;
  lastEarnBackGrant: EarnBackGrantNotice | null;
  nextRoundNumber: number | null;
  isSubmitting: boolean;
  onStartNextRound?: () => void;
};

/**
 * Displays a locked-in Mode 2 human judgment with its chosen reaction stamps,
 * optional judge note, earn-back meter, and next-round CTA.
 */
export default function HumanVerdictSummary({
  round,
  judgment,
  winnerContestant,
  mode2JudgedRoundsCount,
  lastEarnBackGrant,
  nextRoundNumber,
  isSubmitting,
  onStartNextRound,
}: HumanVerdictSummaryProps) {
  const validStamps = judgment.whyTags.filter((tag): tag is ReactionStampId =>
    isReactionStampId(tag)
  );

  return (
    <Card
      as="section"
      variant="stage"
      padding="md"
      aria-label={TEXT.sectionLabel}
      className="flex flex-col gap-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-2">
          <Badge
            variant="gold"
            size="sm"
            icon={<Crown className="h-3.5 w-3.5" aria-hidden="true" />}
            className="w-fit"
          >
            {TEXT.verdictHeading(
              round.roundNumber,
              winnerContestant?.displayName ?? ""
            )}
          </Badge>

          <div className="flex flex-wrap gap-2">
            {validStamps.map((stampId) => (
              <ReactionStamp key={stampId} stampId={stampId} size="sm" />
            ))}
          </div>
        </div>

        <EarnBackMeter
          judgedRoundsCount={mode2JudgedRoundsCount}
          lastEarnBackGrant={lastEarnBackGrant}
        />
      </div>

      {judgment.comment ? (
        <p className="text-sm text-[var(--pf-ink)]">{judgment.comment}</p>
      ) : null}

      {nextRoundNumber !== null && onStartNextRound ? (
        <div className="flex justify-end">
          <Button
            variant="primary"
            size="lg"
            isLoading={isSubmitting}
            loadingText={TEXT.generatingLabel}
            leftIcon={<Play className="h-4 w-4" aria-hidden="true" />}
            onClick={onStartNextRound}
          >
            {TEXT.startNextRound(nextRoundNumber)}
          </Button>
        </div>
      ) : null}
    </Card>
  );
}
