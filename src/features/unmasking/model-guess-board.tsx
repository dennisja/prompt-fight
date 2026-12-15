"use client";

import { useState } from "react";

import { AI_PROVIDER_IDS, type AiProviderId } from "@/lib/ai";
import type {
  SerializedContestant,
  SubmitModelGuessesResult,
} from "@/lib/matches";
import { Badge, Button, Card, MascotAvatar, PillTag } from "@/ui";
import { AlertCircle, Eye, Lock, Search, Sparkles } from "@/ui/icons";

import {
  assignProviderToContestant,
  findLeftoverProvider,
  PROVIDER_CHIP_LABELS,
  readGuessErrorMessage,
  resolveMascotId,
  type AssignmentMap,
} from "./unmasking-helpers";

const TEXT = {
  sectionLabel: "Guess Which Model Is Which",
  eyebrow: "Pre-Reveal Detective Challenge",
  heading: "Guess Which Model Is Behind Each Mask",
  subheading:
    "Tap a provider chip for each mascot. Nail all 3 on your first sweep to earn +1 Model Detective bonus credit!",
  suspectedJudgeLabel: "Suspected 4th-Provider Judge:",
  suspectedJudgePending: "Assign all 3 mascots to deduce the Judge",
  assignedTag: (label: string) => `Assigned: ${label}`,
  unassignedTag: "Unassigned",
  submitCta: "Lock In Guesses & Unmask",
  submittingCta: "Unmasking...",
  skipCta: "Skip straight to reveal",
  fallbackError: "Could not submit your guesses. Please try again.",
  networkError: "Network error — please check your connection and retry.",
  chipGroupLabel: (name: string) => `Choose model provider for ${name}`,
} as const;

export type ModelGuessBoardProps = {
  matchId: string;
  contestants: readonly SerializedContestant[];
  judgePersonaName?: string;
  onUnmasked: (result: SubmitModelGuessesResult) => void;
};

/**
 * Pre-reveal detective mini-game letting players or replay viewers assign
 * `{OpenAI, Gemini, Grok, Claude}` to the 3 masked mascots before unmasking.
 */
export default function ModelGuessBoard({
  matchId,
  contestants,
  judgePersonaName,
  onUnmasked,
}: ModelGuessBoardProps) {
  const [assignments, setAssignments] = useState<AssignmentMap>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isComplete =
    contestants.length > 0 &&
    contestants.every((contestant) => Boolean(assignments[contestant.id]));
  const suspectedJudge = findLeftoverProvider(assignments, contestants.length);

  function handleChipClick(contestantId: string, provider: AiProviderId): void {
    setErrorMessage(null);
    setAssignments((prev) =>
      assignProviderToContestant(prev, contestantId, provider)
    );
  }

  async function submitPayload(isSkipped: boolean): Promise<void> {
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const response = await fetch(`/api/matches/${matchId}/guesses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isSkipped ? { isSkipped: true } : { guesses: assignments }
        ),
      });
      if (!response.ok) {
        const message = await readGuessErrorMessage(
          response,
          TEXT.fallbackError
        );
        setErrorMessage(message);
        return;
      }
      const result = (await response.json()) as SubmitModelGuessesResult;
      onUnmasked(result);
    } catch {
      setErrorMessage(TEXT.networkError);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card
      as="section"
      variant="elevated"
      padding="md"
      aria-label={TEXT.sectionLabel}
      className="flex flex-col gap-5"
    >
      <div className="flex flex-col gap-1.5">
        <Badge
          variant="accent"
          size="sm"
          icon={<Search className="h-3.5 w-3.5" aria-hidden="true" />}
          className="w-fit"
        >
          {TEXT.eyebrow}
        </Badge>
        <h4 className="font-[family-name:var(--pf-font-display)] text-xl font-black text-[var(--pf-ink)]">
          {TEXT.heading}
        </h4>
        <p className="text-sm text-[var(--pf-muted)]">{TEXT.subheading}</p>
      </div>

      {errorMessage ? (
        <Card
          variant="subtle"
          padding="sm"
          role="alert"
          className="flex items-center gap-2 border-[color:var(--pf-danger)] text-sm font-semibold text-[var(--pf-danger)]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </Card>
      ) : null}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {contestants.map((contestant) => {
          const assigned = assignments[contestant.id];
          return (
            <Card
              key={contestant.id}
              variant="subtle"
              padding="sm"
              className="flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <MascotAvatar
                    mascotId={resolveMascotId(contestant.mascotId)}
                    size="sm"
                    label={contestant.displayName}
                  />
                  <span className="font-bold text-[var(--pf-ink)]">
                    {contestant.displayName}
                  </span>
                </div>
                <Badge variant={assigned ? "accent" : "neutral"} size="sm">
                  {assigned
                    ? TEXT.assignedTag(PROVIDER_CHIP_LABELS[assigned])
                    : TEXT.unassignedTag}
                </Badge>
              </div>

              <div
                role="group"
                aria-label={TEXT.chipGroupLabel(contestant.displayName)}
                className="flex flex-wrap gap-1.5"
              >
                {AI_PROVIDER_IDS.map((providerId) => (
                  <PillTag
                    key={providerId}
                    size="sm"
                    isSelected={assigned === providerId}
                    disabled={isSubmitting}
                    onClick={() => handleChipClick(contestant.id, providerId)}
                  >
                    {PROVIDER_CHIP_LABELS[providerId]}
                  </PillTag>
                ))}
              </div>
            </Card>
          );
        })}
      </div>

      <Card
        variant="subtle"
        padding="sm"
        className="flex flex-wrap items-center justify-between gap-2"
      >
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--pf-ink)]">
          <Sparkles
            className="h-4 w-4 text-[var(--pf-accent)]"
            aria-hidden="true"
          />
          {TEXT.suspectedJudgeLabel}
          {judgePersonaName ? ` (${judgePersonaName})` : null}
        </span>
        <Badge
          variant={suspectedJudge ? "gold" : "neutral"}
          size="sm"
          data-testid="suspected-judge-badge"
        >
          {suspectedJudge
            ? PROVIDER_CHIP_LABELS[suspectedJudge]
            : TEXT.suspectedJudgePending}
        </Badge>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="primary"
          size="md"
          disabled={!isComplete || isSubmitting}
          isLoading={isSubmitting}
          leftIcon={<Lock className="h-4 w-4" aria-hidden="true" />}
          onClick={() => void submitPayload(false)}
        >
          {isSubmitting ? TEXT.submittingCta : TEXT.submitCta}
        </Button>

        <Button
          variant="ghost"
          size="sm"
          disabled={isSubmitting}
          leftIcon={<Eye className="h-4 w-4" aria-hidden="true" />}
          onClick={() => void submitPayload(true)}
        >
          {TEXT.skipCta}
        </Button>
      </div>
    </Card>
  );
}
