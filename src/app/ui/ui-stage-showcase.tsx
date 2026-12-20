"use client";

import { useState } from "react";

import {
  Badge,
  Button,
  ContestantSlot,
  Eye,
  Play,
  REACTION_STAMP_IDS,
  ReactionStamp,
  RotateCcw,
  ScorePaddle,
  SpeechBubble,
  StageFrame,
  StageThemePicker,
  type MascotId,
  type ReactionStampId,
} from "@/ui";

const TEXT = {
  stageArenaLabel: "Comedy Arena • Roast Me",
  stageTitle:
    "Prompt: “I color-code my weekend grocery runs in Jira and hold Sunday retros with my cat.”",
  stageSubtitle:
    "Cross-provider AI Judge seated blind • Switch themes above to morph spotlights, props, borders, and paddles live.",
  replayTypewriter: "Replay Typewriter",
  hidePaddles: "Hide Paddles",
  flipPaddles: "Flip Paddles",
  unmaskModels: "Unmask Models",
  remaskModels: "Re-Mask Models",
  roundBadge: "Round 2",
  judgeLabel: "Judge Score",
  dockTitle: "Mode 2 Human Judge Stamps — Tap Why This Round Landed",
  selectedCount: (count: number) => `${count} selected`,
} as const;

type MockContestant = {
  mascotId: MascotId;
  slotLabel: string;
  totalScore: number;
  roundScore: number;
  isWinner: boolean;
  providerLabel: string;
  quote: string;
};

const MOCK_CONTESTANTS: readonly MockContestant[] = [
  {
    mascotId: "velvet-fox",
    slotLabel: "Contestant A",
    totalScore: 19.4,
    roundScore: 9.8,
    isWinner: true,
    providerLabel: "Claude Sonnet",
    quote:
      "Your cat didn't miss the sprint goal—he moved your dignity to the icebox backlog and closed the ticket as Won't Fix.",
  },
  {
    mascotId: "toaster-knight",
    slotLabel: "Contestant B",
    totalScore: 17.6,
    roundScore: 8.6,
    isWinner: false,
    providerLabel: "OpenAI GPT",
    quote:
      "Even the produce aisle requires story points with you: three avocados blocked on ripeness dependencies until Q3.",
  },
  {
    mascotId: "professor-cactus",
    slotLabel: "Contestant C",
    totalScore: 16.9,
    roundScore: 8.2,
    isWinner: false,
    providerLabel: "Gemini Pro",
    quote:
      "Per Reviewer #2, your feline stakeholder purred purely out of pity during your burndown chart presentation.",
  },
];

export default function UiStageShowcase() {
  const [arePaddlesRevealed, setArePaddlesRevealed] = useState(true);
  const [isUnmasked, setIsUnmasked] = useState(false);
  const [replayCount, setReplayCount] = useState(0);
  const [activeStamps, setActiveStamps] = useState<ReactionStampId[]>([
    "clever",
    "specific",
  ]);

  function handleStampToggle(
    stampId: ReactionStampId,
    nextSelected: boolean
  ): void {
    setActiveStamps((prev) =>
      nextSelected
        ? [...prev, stampId]
        : prev.filter((existing) => existing !== stampId)
    );
  }

  return (
    <StageFrame
      arenaLabel={TEXT.stageArenaLabel}
      title={TEXT.stageTitle}
      subtitle={TEXT.stageSubtitle}
      currentRound={2}
      totalRounds={3}
      headerActions={
        <>
          <StageThemePicker size="sm" ariaLabel="Stage preview theme" />
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
            onClick={() => setReplayCount((prev) => prev + 1)}
          >
            {TEXT.replayTypewriter}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Play className="h-3.5 w-3.5" aria-hidden="true" />}
            onClick={() => setArePaddlesRevealed((prev) => !prev)}
          >
            {arePaddlesRevealed ? TEXT.hidePaddles : TEXT.flipPaddles}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Eye className="h-3.5 w-3.5" aria-hidden="true" />}
            onClick={() => setIsUnmasked((prev) => !prev)}
          >
            {isUnmasked ? TEXT.remaskModels : TEXT.unmaskModels}
          </Button>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-[family-name:var(--pf-font-display)] text-sm font-bold">
              {TEXT.dockTitle}
            </span>
            <Badge variant="accent" size="sm">
              {TEXT.selectedCount(activeStamps.length)}
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {REACTION_STAMP_IDS.map((stampId) => (
              <ReactionStamp
                key={stampId}
                stampId={stampId}
                isSelected={activeStamps.includes(stampId)}
                onToggle={handleStampToggle}
              />
            ))}
          </div>
        </div>
      }
    >
      <div className="grid gap-6 lg:grid-cols-3">
        {MOCK_CONTESTANTS.map((contestant) => (
          <div key={contestant.mascotId} className="flex flex-col gap-4">
            <ContestantSlot
              mascotId={contestant.mascotId}
              slotLabel={contestant.slotLabel}
              totalScore={contestant.totalScore}
              isWinner={contestant.isWinner}
              unmaskedProvider={
                isUnmasked ? contestant.providerLabel : undefined
              }
            />

            <SpeechBubble
              content={contestant.quote}
              roundLabel={TEXT.roundBadge}
              isWinner={contestant.isWinner}
              animateReveal={replayCount > 0}
              replayKey={replayCount}
              showWordCount
            />

            <div className="flex justify-center pt-1">
              <ScorePaddle
                score={contestant.roundScore}
                isRevealed={arePaddlesRevealed}
                judgeLabel={TEXT.judgeLabel}
              />
            </div>
          </div>
        ))}
      </div>
    </StageFrame>
  );
}
