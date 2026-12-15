"use client";

import type { JudgePersonaConfig } from "@/lib/arenas";
import type { SerializedContestant, SerializedMatchRound } from "@/lib/matches";
import { Badge, Button, Card } from "@/ui";
import { Crown, Flame, Play, Sparkles, Zap } from "@/ui/icons";

const TEXT = {
  panelLabel: "AI Judge Verdict",
  roundWinnerLabel: (name: string) => `Round Winner: ${name}`,
  continueTopicBadge: "STAYING ON THIS TOPIC",
  newPromptBadge: "CURVEBALL NEW PROMPT!",
  nextPromptLabel: "Up next from the Judge:",
  defaultBanter:
    "The paddles are up — here is the official call for this round.",
  startNextRound: (roundNumber: number) => `Start Round ${roundNumber}`,
  startingNextRound: "Generating next round...",
} as const;

export type JudgeVerdictPanelProps = {
  judgePersona: JudgePersonaConfig;
  round: SerializedMatchRound;
  winnerContestant: SerializedContestant | null;
  nextRoundNumber: number | null;
  isSubmitting: boolean;
  onStartNextRound?: () => void;
};

/**
 * Mode 1 AI Judge verdict panel showing the judge persona's commentary, round
 * winner callout, escalation decision banner, and next-round CTA.
 */
export default function JudgeVerdictPanel({
  judgePersona,
  round,
  winnerContestant,
  nextRoundNumber,
  isSubmitting,
  onStartNextRound,
}: JudgeVerdictPanelProps) {
  const isNewPrompt = round.judgeDecision === "new_prompt";
  const hasDecision = round.judgeDecision === "continue_topic" || isNewPrompt;
  const commentary =
    round.judgeSummary && round.judgeSummary.trim().length > 0
      ? round.judgeSummary
      : TEXT.defaultBanter;

  return (
    <Card
      as="section"
      variant="stage"
      padding="md"
      aria-label={TEXT.panelLabel}
      className="flex flex-col gap-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="accent"
              size="sm"
              icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {judgePersona.title}
            </Badge>

            {winnerContestant ? (
              <Badge
                variant="gold"
                size="sm"
                icon={<Crown className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {TEXT.roundWinnerLabel(winnerContestant.displayName)}
              </Badge>
            ) : null}
          </div>

          <h3 className="font-[family-name:var(--pf-font-display)] text-lg font-extrabold text-[var(--pf-ink)] sm:text-xl">
            {judgePersona.name}
          </h3>
        </div>

        {hasDecision ? (
          <Badge
            variant={isNewPrompt ? "warning" : "success"}
            size="md"
            icon={
              isNewPrompt ? (
                <Zap className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              )
            }
          >
            {isNewPrompt ? TEXT.newPromptBadge : TEXT.continueTopicBadge}
          </Badge>
        ) : null}
      </div>

      <p className="text-sm leading-relaxed text-[var(--pf-ink)] sm:text-base">
        {commentary}
      </p>

      {round.nextPromptSuggestion ? (
        <Card
          variant="subtle"
          padding="sm"
          className="flex flex-col gap-1 text-sm"
        >
          <span className="text-xs font-bold tracking-wider text-[var(--pf-muted)] uppercase">
            {TEXT.nextPromptLabel}
          </span>
          <p className="font-semibold text-[var(--pf-ink)]">
            {round.nextPromptSuggestion}
          </p>
        </Card>
      ) : null}

      {nextRoundNumber !== null && onStartNextRound ? (
        <div className="flex justify-end pt-1">
          <Button
            variant="primary"
            size="lg"
            isLoading={isSubmitting}
            loadingText={TEXT.startingNextRound}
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
