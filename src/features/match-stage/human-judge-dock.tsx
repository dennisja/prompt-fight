"use client";

import { useState, type FormEvent } from "react";

import {
  MAX_JUDGMENT_COMMENT_LENGTH,
  MAX_NEXT_PROMPT_OVERRIDE_LENGTH,
} from "@/lib/matches/schemas";
import type {
  SerializedContestant,
  SerializedMatchRound,
} from "@/lib/matches/serializer";
import {
  Badge,
  Button,
  Card,
  ReactionStamp,
  Textarea,
  type ReactionStampId,
} from "@/ui";
import { Check, Crown } from "@/ui/icons";

import EarnBackMeter from "./earn-back-meter";
import type { EarnBackGrantNotice } from "./match-stage-reducer";
import type { SubmitJudgmentPayload } from "./use-match-controller";

const TEXT = {
  dockLabel: "Human Judge Dock",
  eyebrow: "Your Turn in the Judge's Chair",
  heading: (roundNumber: number) => `Crown the Round ${roundNumber} Winner`,
  winnerStepLabel: "1. Pick the round winner",
  tagsStepLabel: "2. Why did they win? (Pick 1–3 stamps)",
  tagsCounter: (selected: number, max: number) => `${selected}/${max} selected`,
  noteLabel: "3. Judge's note (optional)",
  notePlaceholder: "Drop a quick zinger or tell us what landed...",
  curveballLabel: "Curveball prompt for next round (optional)",
  curveballPlaceholder: "Leave blank to escalate the current topic...",
  submitButton: "Lock In Verdict",
  submitFinalButton: "Lock In Final Verdict",
  submittingButton: "Saving verdict...",
  winnerRequiredError: "Pick a round winner before locking in your verdict.",
  tagsRequiredError: "Select at least 1 reaction stamp to explain your call.",
} as const;

const MAX_WHY_TAGS = 3;

function toggleWhyTag(
  prev: ReactionStampId[],
  stampId: ReactionStampId,
  next: boolean
): ReactionStampId[] {
  if (!next) return prev.filter((id) => id !== stampId);
  return prev.length >= MAX_WHY_TAGS || prev.includes(stampId)
    ? prev
    : [...prev, stampId];
}

export type HumanJudgeDockProps = {
  contestants: readonly SerializedContestant[];
  round: SerializedMatchRound;
  whyStamps: readonly ReactionStampId[];
  mode2JudgedRoundsCount: number;
  lastEarnBackGrant: EarnBackGrantNotice | null;
  isSubmitting: boolean;
  isFinalRound: boolean;
  onSubmitJudgment: (input: SubmitJudgmentPayload) => Promise<boolean>;
};

/**
 * Mode 2 interactive judging dock: pick a round winner, apply 1–3 reaction
 * stamps, add an optional judge note, and track live `X/3` earn-back progress.
 */
export default function HumanJudgeDock({
  contestants,
  round,
  whyStamps,
  mode2JudgedRoundsCount,
  lastEarnBackGrant,
  isSubmitting,
  isFinalRound,
  onSubmitJudgment,
}: HumanJudgeDockProps) {
  const [selectedWinnerId, setSelectedWinnerId] = useState<string | null>(null);
  const [selectedTags, setSelectedTags] = useState<ReactionStampId[]>([]);
  const [comment, setComment] = useState("");
  const [nextPromptOverride, setNextPromptOverride] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ): Promise<void> {
    event.preventDefault();
    if (!selectedWinnerId) return setValidationError(TEXT.winnerRequiredError);
    if (selectedTags.length === 0)
      return setValidationError(TEXT.tagsRequiredError);
    setValidationError(null);
    const trimmedOverride = nextPromptOverride.trim();
    await onSubmitJudgment({
      roundId: round.id,
      winnerContestantId: selectedWinnerId,
      whyTags: selectedTags,
      comment: comment.trim() || undefined,
      nextPromptOverride:
        !isFinalRound && trimmedOverride ? trimmedOverride : undefined,
    });
  }

  return (
    <Card
      as="section"
      variant="stage"
      padding="md"
      aria-label={TEXT.dockLabel}
      className="flex flex-col gap-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <Badge
            variant="accent"
            size="sm"
            icon={<Crown className="h-3.5 w-3.5" aria-hidden="true" />}
            className="w-fit"
          >
            {TEXT.eyebrow}
          </Badge>
          <h3 className="font-[family-name:var(--pf-font-display)] text-lg font-extrabold text-[var(--pf-ink)] sm:text-xl">
            {TEXT.heading(round.roundNumber)}
          </h3>
        </div>
        <EarnBackMeter
          judgedRoundsCount={mode2JudgedRoundsCount}
          lastEarnBackGrant={lastEarnBackGrant}
        />
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-bold text-[var(--pf-ink)]">
            {TEXT.winnerStepLabel}
          </span>
          <div
            role="radiogroup"
            aria-label={TEXT.winnerStepLabel}
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
          >
            {contestants.map((contestant) => {
              const isSelected = selectedWinnerId === contestant.id;
              const Icon = isSelected ? Check : Crown;
              return (
                <Button
                  key={contestant.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  variant={isSelected ? "stamp" : "secondary"}
                  size="md"
                  disabled={isSubmitting}
                  leftIcon={<Icon className="h-4 w-4" aria-hidden="true" />}
                  onClick={() => {
                    setValidationError(null);
                    setSelectedWinnerId(contestant.id);
                  }}
                >
                  {contestant.displayName}
                </Button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold text-[var(--pf-ink)]">
              {TEXT.tagsStepLabel}
            </span>
            <Badge variant="neutral" size="sm">
              {TEXT.tagsCounter(selectedTags.length, MAX_WHY_TAGS)}
            </Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            {whyStamps.map((stampId) => (
              <ReactionStamp
                key={stampId}
                stampId={stampId}
                isSelected={selectedTags.includes(stampId)}
                disabled={
                  isSubmitting ||
                  (!selectedTags.includes(stampId) &&
                    selectedTags.length >= MAX_WHY_TAGS)
                }
                onToggle={(id, next) => {
                  setValidationError(null);
                  setSelectedTags((prev) => toggleWhyTag(prev, id, next));
                }}
              />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Textarea
            label={TEXT.noteLabel}
            placeholder={TEXT.notePlaceholder}
            value={comment}
            maxLength={MAX_JUDGMENT_COMMENT_LENGTH}
            showCharCount
            rows={2}
            disabled={isSubmitting}
            onChange={(event) => setComment(event.target.value)}
          />
          {!isFinalRound ? (
            <Textarea
              label={TEXT.curveballLabel}
              placeholder={TEXT.curveballPlaceholder}
              value={nextPromptOverride}
              maxLength={MAX_NEXT_PROMPT_OVERRIDE_LENGTH}
              showCharCount
              rows={2}
              disabled={isSubmitting}
              onChange={(event) => setNextPromptOverride(event.target.value)}
            />
          ) : null}
        </div>

        {validationError ? (
          <p
            role="alert"
            className="text-sm font-semibold text-[var(--pf-danger)]"
          >
            {validationError}
          </p>
        ) : null}

        <div className="flex justify-end">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={isSubmitting}
            loadingText={TEXT.submittingButton}
            leftIcon={<Check className="h-4 w-4" aria-hidden="true" />}
          >
            {isFinalRound ? TEXT.submitFinalButton : TEXT.submitButton}
          </Button>
        </div>
      </form>
    </Card>
  );
}
