"use client";

import Link from "next/link";
import { useState } from "react";

import type { SubmitModelGuessesResult } from "@/lib/matches";
import { Badge, Button, Card, MascotAvatar } from "@/ui";
import { Check, Eye, Mic, Play, Share2, Sparkles, Trophy, X } from "@/ui/icons";

import {
  getProviderDisplayName,
  resolveHeadlineBadge,
  resolveMascotId,
} from "./unmasking-helpers";

const TEXT = {
  sectionLabel: "Unmasking Ceremony",
  eyebrow: "Masks Off",
  heading: "The True Models Behind the Masks",
  perfectWithBonus: (correct: number, total: number) =>
    `${correct}/${total} — MODEL DETECTIVE! +1 Bonus Credit`,
  perfectNoBonus: (correct: number, total: number) =>
    `${correct}/${total} — MODEL DETECTIVE!`,
  scoreBadge: (correct: number, total: number) =>
    `${correct}/${total} Guessed Correctly`,
  skippedBadge: "Skipped to Reveal",
  nailedItBadge: "Nailed It",
  missedBadge: (guessedLabel: string) => `Guessed ${guessedLabel}`,
  revealedBadge: "Unmasked",
  judgeEyebrow: "4th-Provider AI Judge",
  judgeFallbackName: "Independent AI Judge",
  modelIdLabel: (modelId: string) => `Model: ${modelId}`,
  copyReplayCta: "Copy Shareable Replay Link",
  copiedReplayCta: "Replay Link Copied!",
  copyFailedHint: (path: string) => `Share link: ${path}`,
  rematchCta: "Start Another Fight",
} as const;

const REMATCH_LINK_CLASSES =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-[var(--pf-radius)] border-[color:var(--pf-border-color)] [border-width:var(--pf-border-width)] [border-style:var(--pf-border-style)] bg-[var(--pf-accent)] px-4 py-2 text-sm font-semibold text-[var(--pf-accent-ink)] [box-shadow:var(--pf-shadow)] transition-all duration-150 hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)] motion-reduce:transition-none";

export type UnmaskingCeremonyProps = {
  result: SubmitModelGuessesResult;
  shareSlug: string;
  judgePersonaName?: string;
  showRematchLink?: boolean;
};

/**
 * Dramatic post-guess unmasking ceremony revealing each masked mascot's true
 * provider + model ID, hit/miss badges, the 4th-provider Judge, and replay sharing.
 */
export default function UnmaskingCeremony({
  result,
  shareSlug,
  judgePersonaName,
  showRematchLink = true,
}: UnmaskingCeremonyProps) {
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "fallback">(
    "idle"
  );
  const headlineBadge = resolveHeadlineBadge(result, {
    skipped: TEXT.skippedBadge,
    perfectWithBonus: TEXT.perfectWithBonus,
    perfectNoBonus: TEXT.perfectNoBonus,
    score: TEXT.scoreBadge,
  });
  const replayPath = `/replay/${shareSlug}`;
  const judgeProviderLabel = getProviderDisplayName(result.judge.judgeProvider);

  async function handleCopyReplayLink(): Promise<void> {
    const fullUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${replayPath}`
        : replayPath;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("fallback");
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
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <Badge
            variant="accent"
            size="sm"
            icon={<Eye className="h-3.5 w-3.5" aria-hidden="true" />}
            className="w-fit"
          >
            {TEXT.eyebrow}
          </Badge>
          <h4 className="font-[family-name:var(--pf-font-display)] text-xl font-black text-[var(--pf-ink)]">
            {TEXT.heading}
          </h4>
        </div>

        <Badge
          variant={headlineBadge.variant}
          size="md"
          icon={
            headlineBadge.variant === "gold" ? (
              <Trophy className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            )
          }
          data-testid="unmasking-score-badge"
        >
          {headlineBadge.label}
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {result.breakdown.map((entry) => {
          const actualLabel = getProviderDisplayName(entry.actualProvider);
          const guessedLabel = entry.guessedProvider
            ? getProviderDisplayName(entry.guessedProvider)
            : null;

          return (
            <Card
              key={entry.contestantId}
              variant={entry.isCorrect ? "stage" : "subtle"}
              padding="sm"
              className="flex flex-col gap-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <MascotAvatar
                    mascotId={resolveMascotId(entry.mascotId)}
                    size="sm"
                    label={entry.displayName}
                  />
                  <span className="font-bold text-[var(--pf-ink)]">
                    {entry.displayName}
                  </span>
                </div>

                {result.isSkipped ? (
                  <Badge variant="neutral" size="sm">
                    {TEXT.revealedBadge}
                  </Badge>
                ) : (
                  <Badge
                    variant={entry.isCorrect ? "success" : "danger"}
                    size="sm"
                    icon={
                      entry.isCorrect ? (
                        <Check className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <X className="h-3 w-3" aria-hidden="true" />
                      )
                    }
                  >
                    {entry.isCorrect
                      ? TEXT.nailedItBadge
                      : TEXT.missedBadge(guessedLabel ?? "None")}
                  </Badge>
                )}
              </div>

              <div className="flex flex-col gap-0.5">
                <span className="font-[family-name:var(--pf-font-display)] text-base font-black text-[var(--pf-ink)]">
                  {actualLabel}
                </span>
                <span className="font-mono text-xs text-[var(--pf-muted)]">
                  {TEXT.modelIdLabel(entry.actualModelId)}
                </span>
              </div>
            </Card>
          );
        })}
      </div>

      <Card
        variant="subtle"
        padding="sm"
        data-testid="unmasked-judge-card"
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex items-center gap-2.5">
          <Badge
            variant="gold"
            size="sm"
            icon={<Mic className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {TEXT.judgeEyebrow}
          </Badge>
          <span className="font-bold text-[var(--pf-ink)]">
            {judgePersonaName ?? TEXT.judgeFallbackName}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="accent" size="sm">
            {judgeProviderLabel}
          </Badge>
          {result.judge.judgeModelId ? (
            <span className="font-mono text-xs text-[var(--pf-muted)]">
              {result.judge.judgeModelId}
            </span>
          ) : null}
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="md"
            leftIcon={
              copyStatus === "copied" ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Share2 className="h-4 w-4" aria-hidden="true" />
              )
            }
            onClick={() => void handleCopyReplayLink()}
          >
            {copyStatus === "copied"
              ? TEXT.copiedReplayCta
              : TEXT.copyReplayCta}
          </Button>
          {copyStatus === "fallback" ? (
            <span className="font-mono text-xs text-[var(--pf-muted)]">
              {TEXT.copyFailedHint(replayPath)}
            </span>
          ) : null}
        </div>

        {showRematchLink ? (
          <Link href="/play/new" className={REMATCH_LINK_CLASSES}>
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>{TEXT.rematchCta}</span>
          </Link>
        ) : null}
      </div>
    </Card>
  );
}
