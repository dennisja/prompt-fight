"use client";

import { Button, Tabs, type TabItem } from "@/ui";
import { ArrowLeft, ChevronRight } from "@/ui/icons";

const TEXT = {
  roundTabsAriaLabel: "Replay rounds",
  skipToFinale: "Jump to Guess & Unmask",
  previousRound: "Previous Round",
  nextRound: "Next Round",
} as const;

export type ReplayRoundTabsProps = {
  items: readonly TabItem<string>[];
  activeRoundIndex: number;
  isFinaleVisible: boolean;
  onSelectRound: (index: number) => void;
  onJumpToFinale: () => void;
};

export function ReplayRoundTabs({
  items,
  activeRoundIndex,
  isFinaleVisible,
  onSelectRound,
  onJumpToFinale,
}: ReplayRoundTabsProps) {
  if (items.length <= 1) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Tabs
        items={items}
        value={String(activeRoundIndex)}
        ariaLabel={TEXT.roundTabsAriaLabel}
        onValueChange={(next) => onSelectRound(Number(next))}
      />
      {!isFinaleVisible ? (
        <Button variant="ghost" size="sm" onClick={onJumpToFinale}>
          {TEXT.skipToFinale}
        </Button>
      ) : null}
    </div>
  );
}

export type ReplayRoundPagerProps = {
  roundCount: number;
  activeRoundIndex: number;
  onSelectRound: (index: number) => void;
};

export default function ReplayRoundPager({
  roundCount,
  activeRoundIndex,
  onSelectRound,
}: ReplayRoundPagerProps) {
  if (roundCount <= 1) return null;
  const isLastRound = activeRoundIndex >= roundCount - 1;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Button
        variant="secondary"
        size="md"
        disabled={activeRoundIndex === 0}
        leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
        onClick={() => onSelectRound(activeRoundIndex - 1)}
      >
        {TEXT.previousRound}
      </Button>
      {!isLastRound ? (
        <Button
          variant="primary"
          size="md"
          rightIcon={<ChevronRight className="h-4 w-4" aria-hidden="true" />}
          onClick={() => onSelectRound(activeRoundIndex + 1)}
        >
          {TEXT.nextRound}
        </Button>
      ) : null}
    </div>
  );
}
