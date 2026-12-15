"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import type { SerializedContestant, SerializedMatch } from "@/lib/matches";
import { Badge, Card } from "@/ui";
import { Crown, Play, Sparkles, Trophy } from "@/ui/icons";

import EarnBackMeter from "./earn-back-meter";
import type { EarnBackGrantNotice } from "./match-stage-reducer";

const TEXT = {
  sectionLabel: "Match Complete Podium",
  eyebrow: "Final Whistle",
  heading: (winnerName: string) => `${winnerName} Takes the Crown!`,
  tieHeading: "Final Standings Are Locked!",
  pointsLabel: (score: number) => `${score.toFixed(1)} pts`,
  rankLabel: (rank: number) => `#${rank}`,
  unmaskSlotHint:
    "All rounds are locked. Identities stay under the mask until the Unmasking Ceremony.",
  rematchCta: "Start Another Fight",
} as const;

const REMATCH_LINK_CLASSES =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-[var(--pf-radius)] border-[color:var(--pf-border-color)] [border-width:var(--pf-border-width)] [border-style:var(--pf-border-style)] bg-[var(--pf-accent)] px-4 py-2 text-sm font-semibold text-[var(--pf-accent-ink)] [box-shadow:var(--pf-shadow)] transition-all duration-150 hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)] motion-reduce:transition-none";

function sortContestantsByScore(
  contestants: readonly SerializedContestant[]
): SerializedContestant[] {
  return [...contestants].sort(
    (a, b) => b.totalScore - a.totalScore || a.slotIndex - b.slotIndex
  );
}

export type MatchPodiumSummaryProps = {
  match: SerializedMatch;
  mode2JudgedRoundsCount: number;
  lastEarnBackGrant: EarnBackGrantNotice | null;
  unmaskingSlot?: ReactNode;
};

/**
 * Completed-match podium summary showing the crowned winner, final standings,
 * Mode 2 earn-back milestone status, and an extension slot for unmasking.
 */
export default function MatchPodiumSummary({
  match,
  mode2JudgedRoundsCount,
  lastEarnBackGrant,
  unmaskingSlot,
}: MatchPodiumSummaryProps) {
  const standings = sortContestantsByScore(match.contestants);
  const champion =
    match.contestants.find((c) => c.id === match.winnerContestantId) ??
    standings[0] ??
    null;

  return (
    <Card
      as="section"
      variant="stage"
      padding="lg"
      aria-label={TEXT.sectionLabel}
      className="flex flex-col gap-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1.5">
          <Badge
            variant="gold"
            size="sm"
            icon={<Trophy className="h-3.5 w-3.5" aria-hidden="true" />}
            className="w-fit"
          >
            {TEXT.eyebrow}
          </Badge>
          <h3 className="font-[family-name:var(--pf-font-display)] text-2xl font-black text-[var(--pf-ink)]">
            {champion ? TEXT.heading(champion.displayName) : TEXT.tieHeading}
          </h3>
        </div>

        {match.mode === "human_judge" ? (
          <EarnBackMeter
            judgedRoundsCount={mode2JudgedRoundsCount}
            lastEarnBackGrant={lastEarnBackGrant}
          />
        ) : null}
      </div>

      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {standings.map((contestant, index) => {
          const isChampion = contestant.id === champion?.id;
          return (
            <li key={contestant.id}>
              <Card
                variant={isChampion ? "stage" : "subtle"}
                padding="sm"
                className="flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2">
                  <Badge variant={isChampion ? "gold" : "neutral"} size="sm">
                    {TEXT.rankLabel(index + 1)}
                  </Badge>
                  <span className="font-bold text-[var(--pf-ink)]">
                    {contestant.displayName}
                  </span>
                </div>
                <Badge
                  variant={isChampion ? "gold" : "accent"}
                  size="sm"
                  icon={
                    isChampion ? (
                      <Crown className="h-3 w-3" aria-hidden="true" />
                    ) : undefined
                  }
                >
                  {TEXT.pointsLabel(contestant.totalScore)}
                </Badge>
              </Card>
            </li>
          );
        })}
      </ol>

      {unmaskingSlot ? (
        <div>{unmaskingSlot}</div>
      ) : (
        <Card
          variant="subtle"
          padding="sm"
          data-testid="unmasking-ceremony-slot"
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <span className="inline-flex items-center gap-2 text-sm text-[var(--pf-muted)]">
            <Sparkles
              className="h-4 w-4 text-[var(--pf-accent)]"
              aria-hidden="true"
            />
            {TEXT.unmaskSlotHint}
          </span>
          <Link href="/play/new" className={REMATCH_LINK_CLASSES}>
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>{TEXT.rematchCta}</span>
          </Link>
        </Card>
      )}
    </Card>
  );
}
