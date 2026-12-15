"use client";

import { MODE2_ROUNDS_PER_EARN_BACK } from "@/lib/credits/types";
import { Badge } from "@/ui";
import { Coins, Sparkles } from "@/ui/icons";

import type { EarnBackGrantNotice } from "./match-stage-reducer";

const TEXT = {
  earnBackProgress: (current: number, target: number) =>
    `Rounds Judged: ${current}/${target} toward +1 Free Fight Credit`,
  earnBackCelebration: (balance: number) =>
    `+1 Fight Credit Earned! Balance: ${balance} credits`,
} as const;

function computeEarnBackProgress(
  judgedCount: number,
  lastGrant: EarnBackGrantNotice | null
): number {
  const remainder = judgedCount % MODE2_ROUNDS_PER_EARN_BACK;
  if (remainder === 0 && lastGrant !== null && judgedCount > 0) {
    return MODE2_ROUNDS_PER_EARN_BACK;
  }
  return remainder;
}

export type EarnBackMeterProps = {
  judgedRoundsCount: number;
  lastEarnBackGrant: EarnBackGrantNotice | null;
};

/**
 * Live Mode 2 earn-back meter (`X/3 toward +1 Free Fight Credit`) with
 * milestone celebration banner whenever a 3-round credit grant fires.
 */
export default function EarnBackMeter({
  judgedRoundsCount,
  lastEarnBackGrant,
}: EarnBackMeterProps) {
  const progressCount = computeEarnBackProgress(
    judgedRoundsCount,
    lastEarnBackGrant
  );
  const progressPercent = Math.round(
    (progressCount / MODE2_ROUNDS_PER_EARN_BACK) * 100
  );
  const label = TEXT.earnBackProgress(
    progressCount,
    MODE2_ROUNDS_PER_EARN_BACK
  );

  return (
    <div className="flex flex-col gap-2">
      <div className="flex min-w-56 flex-col gap-1.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--pf-ink)]">
          <Coins
            className="h-3.5 w-3.5 text-[var(--pf-gold)]"
            aria-hidden="true"
          />
          {label}
        </span>
        <div
          role="progressbar"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={MODE2_ROUNDS_PER_EARN_BACK}
          aria-valuenow={progressCount}
          className="h-2.5 w-full overflow-hidden rounded-full border border-[color:var(--pf-border-color)] bg-[var(--pf-surface-raised)]"
        >
          <div
            className="h-full bg-[var(--pf-gold)] transition-all duration-300 motion-reduce:transition-none"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {lastEarnBackGrant ? (
        <Badge
          variant="success"
          size="md"
          icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
          role="status"
          className="w-fit"
        >
          {TEXT.earnBackCelebration(lastEarnBackGrant.balance)}
        </Badge>
      ) : null}
    </div>
  );
}
