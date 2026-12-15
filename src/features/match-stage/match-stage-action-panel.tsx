"use client";

import type { JudgePersonaConfig } from "@/lib/arenas";
import type {
  SerializedContestant,
  SerializedMatch,
  SerializedMatchRound,
} from "@/lib/matches";
import { Button, Card, type ReactionStampId } from "@/ui";
import { Loader2, Play } from "@/ui/icons";

import HumanJudgeDock from "./human-judge-dock";
import HumanVerdictSummary from "./human-verdict-summary";
import JudgeVerdictPanel from "./judge-verdict-panel";
import type {
  EarnBackGrantNotice,
  MatchStagePhase,
} from "./match-stage-reducer";
import type { SubmitJudgmentPayload } from "./use-match-controller";

const TEXT = {
  readyHeading: "Contestants Are Behind the Curtain",
  readyBody:
    "Three masked frontier models are warmed up and waiting for your cue. Kick off Round 1 to open the curtains.",
  startRound1: "Start Round 1",
  generatingLabel: "Generating round...",
  generatingBanner: "Three masked contestants are stepping up to the mic...",
} as const;

export type MatchStageActionPanelProps = {
  match: SerializedMatch;
  activeRound: SerializedMatchRound | null;
  roundWinner: SerializedContestant | null;
  judgePersona: JudgePersonaConfig;
  whyStamps: readonly ReactionStampId[];
  phase: MatchStagePhase;
  isSubmitting: boolean;
  isViewingLatestRound: boolean;
  nextRoundNumber: number | null;
  mode2JudgedRoundsCount: number;
  lastEarnBackGrant: EarnBackGrantNotice | null;
  onStartNextRound?: () => void;
  onSubmitJudgment: (input: SubmitJudgmentPayload) => Promise<boolean>;
};

/**
 * Renders the active stage control surface for the current round phase:
 * Round 1 kickoff, generating spinner, Mode 1 AI verdict, or Mode 2 judge dock.
 */
export default function MatchStageActionPanel({
  match,
  activeRound,
  roundWinner,
  judgePersona,
  whyStamps,
  phase,
  isSubmitting,
  isViewingLatestRound,
  nextRoundNumber,
  mode2JudgedRoundsCount,
  lastEarnBackGrant,
  onStartNextRound,
  onSubmitJudgment,
}: MatchStageActionPanelProps) {
  if (phase === "ready") {
    return (
      <Card
        variant="stage"
        padding="md"
        className="flex flex-col items-center gap-3 text-center"
      >
        <h3 className="font-[family-name:var(--pf-font-display)] text-xl font-extrabold text-[var(--pf-ink)]">
          {TEXT.readyHeading}
        </h3>
        <p className="max-w-xl text-sm text-[var(--pf-muted)]">
          {TEXT.readyBody}
        </p>
        <Button
          variant="primary"
          size="lg"
          isLoading={isSubmitting}
          loadingText={TEXT.generatingLabel}
          leftIcon={<Play className="h-4 w-4" aria-hidden="true" />}
          onClick={onStartNextRound}
        >
          {TEXT.startRound1}
        </Button>
      </Card>
    );
  }

  if (phase === "generating") {
    return (
      <Card
        variant="subtle"
        padding="md"
        role="status"
        className="flex items-center justify-center gap-3 text-sm font-semibold text-[var(--pf-ink)]"
      >
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        <span>{TEXT.generatingBanner}</span>
      </Card>
    );
  }

  if (!activeRound) {
    return null;
  }

  const isMode2 = match.mode === "human_judge";
  const scopedNextRound = isViewingLatestRound ? nextRoundNumber : null;

  if (!isMode2 && activeRound.status === "completed") {
    return (
      <JudgeVerdictPanel
        judgePersona={judgePersona}
        round={activeRound}
        winnerContestant={roundWinner}
        nextRoundNumber={scopedNextRound}
        isSubmitting={isSubmitting}
        onStartNextRound={onStartNextRound}
      />
    );
  }

  if (isMode2 && activeRound.status === "awaiting_human_judge") {
    return (
      <HumanJudgeDock
        key={activeRound.id}
        contestants={match.contestants}
        round={activeRound}
        whyStamps={whyStamps}
        mode2JudgedRoundsCount={mode2JudgedRoundsCount}
        lastEarnBackGrant={lastEarnBackGrant}
        isSubmitting={isSubmitting}
        isFinalRound={activeRound.roundNumber === match.totalRounds}
        onSubmitJudgment={onSubmitJudgment}
      />
    );
  }

  const activeJudgment = activeRound.humanJudgments[0] ?? null;
  if (isMode2 && activeRound.status === "completed" && activeJudgment) {
    return (
      <HumanVerdictSummary
        round={activeRound}
        judgment={activeJudgment}
        winnerContestant={roundWinner}
        mode2JudgedRoundsCount={mode2JudgedRoundsCount}
        lastEarnBackGrant={lastEarnBackGrant}
        nextRoundNumber={scopedNextRound}
        isSubmitting={isSubmitting}
        onStartNextRound={onStartNextRound}
      />
    );
  }

  return null;
}
