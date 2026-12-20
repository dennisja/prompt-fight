"use client";

import Link from "next/link";

import type { MatchMode } from "@/lib/matches/schemas";
import { Button, Card } from "@/ui";
import { AlertCircle, Coins, Play } from "@/ui/icons";

const TEXT = {
  submit: {
    autonomous: "Start AI Show (1 Credit)",
    human_judge: "Start & Take the Judge's Chair (Free)",
    loading: "Warming up the stage...",
  },
  outOfCredits: {
    topUpLink: "Top Up Credits",
    switchToMode2: "Switch to Mode 2 (Free)",
  },
} as const;

const TOP_UP_LINK_CLASSES =
  "inline-flex min-h-8 items-center gap-1.5 rounded-[var(--pf-radius)] border-[color:var(--pf-border-color)] [border-width:var(--pf-border-width)] [border-style:var(--pf-border-style)] bg-[var(--pf-gold)] px-3 py-1.5 text-xs font-semibold text-[var(--pf-gold-ink)] [box-shadow:var(--pf-shadow)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pf-accent)]";

export type SubmitActionsProps = {
  mode: MatchMode;
  isSubmitting: boolean;
  outOfCreditsMessage: string | null;
  submitError: string | null;
  onSwitchToMode2: () => void;
};

export default function SubmitActions({
  mode,
  isSubmitting,
  outOfCreditsMessage,
  submitError,
  onSwitchToMode2,
}: SubmitActionsProps) {
  return (
    <>
      {outOfCreditsMessage ? (
        <Card
          role="alert"
          variant="subtle"
          padding="md"
          className="flex flex-col gap-3 border-[color:var(--pf-danger)]"
        >
          <div className="flex items-start gap-2 text-sm font-semibold text-[var(--pf-danger)]">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span>{outOfCreditsMessage}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/credits" className={TOP_UP_LINK_CLASSES}>
              <Coins className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{TEXT.outOfCredits.topUpLink}</span>
            </Link>
            <Button variant="secondary" size="sm" onClick={onSwitchToMode2}>
              {TEXT.outOfCredits.switchToMode2}
            </Button>
          </div>
        </Card>
      ) : null}

      {submitError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[var(--pf-radius)] border border-[color:var(--pf-danger)] bg-[var(--pf-surface)] px-3.5 py-2.5 text-sm font-semibold text-[var(--pf-danger)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{submitError}</span>
        </div>
      ) : null}

      <Button
        type="submit"
        variant="primary"
        size="lg"
        isLoading={isSubmitting}
        loadingText={TEXT.submit.loading}
        leftIcon={<Play className="h-4 w-4" aria-hidden="true" />}
        className="w-full"
      >
        {mode === "autonomous"
          ? TEXT.submit.autonomous
          : TEXT.submit.human_judge}
      </Button>
    </>
  );
}
