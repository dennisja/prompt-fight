"use client";

import Link from "next/link";

import ModelGuessBoard from "@/features/unmasking/model-guess-board";
import UnmaskingCeremony from "@/features/unmasking/unmasking-ceremony";
import type {
  SerializedContestant,
  SerializedMatch,
  SubmitModelGuessesResult,
} from "@/lib/matches";
import { Badge, Card } from "@/ui";
import { Play, Trophy } from "@/ui/icons";

const TEXT = {
  finaleEyebrow: "Finale & Unmasking",
  finaleHeading: (winnerName: string) => `${winnerName} Won the Match!`,
  finaleTieHeading: "Final Whistle!",
  ctaEyebrow: "Your Turn on Stage",
  ctaHeading: "Ready to pit frontier models against your own prompt?",
  ctaDescription:
    "Launch a fresh 3-round PromptFight in any Arena Pack or take the Human Judge chair to earn free Fight Credits.",
  startOwnCta: "Start Your Own PromptFight",
} as const;

const CTA_LINK_CLASSES =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-[var(--pf-radius)] border-[color:var(--pf-border-color)] [border-width:var(--pf-border-width)] [border-style:var(--pf-border-style)] bg-[var(--pf-accent)] px-4 py-2 text-sm font-semibold text-[var(--pf-accent-ink)] [box-shadow:var(--pf-shadow)] transition-all duration-150 hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)] motion-reduce:transition-none";

export type ReplayFinaleSectionProps = {
  match: SerializedMatch;
  champion: SerializedContestant | null;
  judgePersonaName: string;
  isFinaleVisible: boolean;
  unmaskResult: SubmitModelGuessesResult | null;
  onUnmasked: (result: SubmitModelGuessesResult) => void;
};

/**
 * Replay finale block combining the Guess-the-Models -> Unmasking Ceremony flow
 * with the public "Start Your Own PromptFight" growth CTA.
 */
export default function ReplayFinaleSection({
  match,
  champion,
  judgePersonaName,
  isFinaleVisible,
  unmaskResult,
  onUnmasked,
}: ReplayFinaleSectionProps) {
  return (
    <>
      {isFinaleVisible ? (
        <Card
          as="section"
          variant="stage"
          padding="lg"
          className="flex flex-col gap-5"
        >
          <div className="flex flex-col gap-1.5">
            <Badge
              variant="gold"
              size="sm"
              icon={<Trophy className="h-3.5 w-3.5" aria-hidden="true" />}
              className="w-fit"
            >
              {TEXT.finaleEyebrow}
            </Badge>
            <h2 className="font-[family-name:var(--pf-font-display)] text-2xl font-black text-[var(--pf-ink)]">
              {champion
                ? TEXT.finaleHeading(champion.displayName)
                : TEXT.finaleTieHeading}
            </h2>
          </div>

          {unmaskResult ? (
            <UnmaskingCeremony
              result={unmaskResult}
              shareSlug={match.shareSlug}
              judgePersonaName={judgePersonaName}
              showRematchLink={false}
            />
          ) : (
            <ModelGuessBoard
              matchId={match.id}
              contestants={match.contestants}
              judgePersonaName={judgePersonaName}
              onUnmasked={onUnmasked}
            />
          )}
        </Card>
      ) : null}

      <Card
        as="section"
        variant="elevated"
        padding="md"
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex flex-col gap-1">
          <Badge variant="accent" size="sm" className="w-fit">
            {TEXT.ctaEyebrow}
          </Badge>
          <h2 className="font-[family-name:var(--pf-font-display)] text-xl font-black text-[var(--pf-ink)]">
            {TEXT.ctaHeading}
          </h2>
          <p className="text-sm text-[var(--pf-muted)]">
            {TEXT.ctaDescription}
          </p>
        </div>
        <Link href="/play/new" className={CTA_LINK_CLASSES}>
          <Play className="h-4 w-4" aria-hidden="true" />
          <span>{TEXT.startOwnCta}</span>
        </Link>
      </Card>
    </>
  );
}
