"use client";

import { useState } from "react";

import MatchStageGrid from "@/features/match-stage/match-stage-grid";
import {
  getArenaFormat,
  getArenaPack,
  getJudgePersona,
  type ArenaId,
  type FormatId,
  type JudgePersonaId,
} from "@/lib/arenas";
import type {
  RoundOverruleStats,
  SerializedContestant,
  SerializedMatch,
  SerializedMatchRound,
  SubmitModelGuessesResult,
} from "@/lib/matches";
import {
  Badge,
  Card,
  DEFAULT_STAGE_THEME,
  isStageThemeId,
  StageFrame,
  StageThemePicker,
  StageThemeProvider,
  type StageThemeId,
  type TabItem,
} from "@/ui";
import { Mic, Sparkles, Users } from "@/ui/icons";

import OverruleJudgeBar from "./overrule-judge-bar";
import ReplayFinaleSection from "./replay-finale-section";
import ReplayRoundPager, { ReplayRoundTabs } from "./replay-round-controls";

const TEXT = {
  replayBadge: "Public Replay",
  mode1Badge: "Mode 1 · AI Judge",
  mode2Badge: "Mode 2 · Human Judge",
  arenaLabel: (arenaName: string, formatName: string) =>
    `${arenaName} · ${formatName}`,
  roundTabLabel: (roundNumber: number) => `Round ${roundNumber}`,
  judgeVerdictEyebrow: (judgeName: string) => `${judgeName}'s Verdict`,
} as const;

function resolveStageTheme(rawTheme: string): StageThemeId {
  return isStageThemeId(rawTheme) ? rawTheme : DEFAULT_STAGE_THEME;
}

function findRoundWinner(
  contestants: readonly SerializedContestant[],
  round: SerializedMatchRound | null
): SerializedContestant | null {
  const winnerId = round?.responses.find((r) => r.isRoundWinner)?.contestantId;
  return winnerId ? (contestants.find((c) => c.id === winnerId) ?? null) : null;
}

function getEmptyOverruleStats(roundId: string): RoundOverruleStats {
  return {
    roundId,
    totalVotes: 0,
    agreedVotes: 0,
    agreementPercent: null,
    votesByContestantId: {},
    viewerPickContestantId: null,
  };
}

export type ReplayTheaterProps = {
  initialMatch: SerializedMatch;
  initialOverruleStats: Record<string, RoundOverruleStats>;
};

/**
 * Public Replay Theater letting unauthenticated visitors step through a
 * completed match round-by-round in its saved Stage Theme, vote to overrule
 * the AI Judge, play Guess-the-Models, and unmask the finale.
 */
export default function ReplayTheater({
  initialMatch,
  initialOverruleStats,
}: ReplayTheaterProps) {
  const [match, setMatch] = useState<SerializedMatch>(initialMatch);
  const [activeRoundIndex, setActiveRoundIndex] = useState(0);
  const [isFinaleVisible, setIsFinaleVisible] = useState(
    initialMatch.rounds.length <= 1
  );
  const [overruleStatsByRoundId, setOverruleStatsByRoundId] =
    useState<Record<string, RoundOverruleStats>>(initialOverruleStats);
  const [unmaskResult, setUnmaskResult] =
    useState<SubmitModelGuessesResult | null>(null);

  const arena = getArenaPack(match.arenaId as ArenaId);
  const format = getArenaFormat(match.formatId as FormatId);
  const judgePersona = getJudgePersona(match.judgePersonaId as JudgePersonaId);
  const isMode2 = match.mode === "human_judge";
  const activeRound = match.rounds[activeRoundIndex] ?? null;
  const roundWinner = findRoundWinner(match.contestants, activeRound);
  const champion =
    match.contestants.find((c) => c.id === match.winnerContestantId) ?? null;
  const roundTabs: TabItem<string>[] = match.rounds.map((round, index) => ({
    id: String(index),
    label: TEXT.roundTabLabel(round.roundNumber),
  }));

  function handleSelectRound(nextIndex: number): void {
    const clamped = Math.max(
      0,
      Math.min(nextIndex, Math.max(0, match.rounds.length - 1))
    );
    setActiveRoundIndex(clamped);
    if (clamped >= match.rounds.length - 1) setIsFinaleVisible(true);
  }

  function handleStatsChange(nextStats: RoundOverruleStats): void {
    setOverruleStatsByRoundId((prev) => ({
      ...prev,
      [nextStats.roundId]: nextStats,
    }));
  }

  function handleUnmasked(result: SubmitModelGuessesResult): void {
    setUnmaskResult(result);
    setMatch(result.match);
  }

  const stageSubtitle =
    activeRound && activeRound.prompt !== match.topic
      ? activeRound.prompt
      : format.tagline;

  return (
    <StageThemeProvider
      initialTheme={resolveStageTheme(match.stageTheme)}
      className="flex flex-1 flex-col"
    >
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        <StageFrame
          title={match.topic}
          subtitle={stageSubtitle}
          arenaLabel={TEXT.arenaLabel(arena.shortName, format.name)}
          currentRound={activeRound?.roundNumber}
          totalRounds={match.totalRounds}
          headerActions={
            <>
              <Badge
                variant="accent"
                size="sm"
                icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {TEXT.replayBadge}
              </Badge>
              <Badge
                variant={isMode2 ? "success" : "neutral"}
                size="sm"
                icon={
                  isMode2 ? (
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                  )
                }
              >
                {isMode2 ? TEXT.mode2Badge : TEXT.mode1Badge}
              </Badge>
              <StageThemePicker size="sm" />
            </>
          }
        >
          <div className="flex flex-col gap-6">
            <ReplayRoundTabs
              items={roundTabs}
              activeRoundIndex={activeRoundIndex}
              isFinaleVisible={isFinaleVisible}
              onSelectRound={handleSelectRound}
              onJumpToFinale={() => handleSelectRound(match.rounds.length - 1)}
            />

            <MatchStageGrid
              match={match}
              activeRound={activeRound}
              animatedRoundId={null}
              phase="completed"
              judgePersona={judgePersona}
            />

            {activeRound?.judgeSummary ? (
              <Card
                variant="subtle"
                padding="sm"
                className="flex flex-col gap-1"
              >
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--pf-muted)]">
                  {TEXT.judgeVerdictEyebrow(judgePersona.name)}
                </span>
                <p className="text-sm leading-relaxed text-[var(--pf-ink)]">
                  {activeRound.judgeSummary}
                </p>
              </Card>
            ) : null}

            {!isMode2 && activeRound ? (
              <OverruleJudgeBar
                matchId={match.id}
                roundId={activeRound.id}
                contestants={match.contestants}
                judgeWinnerContestantId={roundWinner?.id ?? null}
                judgeWinnerName={roundWinner?.displayName ?? null}
                stats={
                  overruleStatsByRoundId[activeRound.id] ??
                  getEmptyOverruleStats(activeRound.id)
                }
                onStatsChange={handleStatsChange}
              />
            ) : null}

            <ReplayRoundPager
              roundCount={match.rounds.length}
              activeRoundIndex={activeRoundIndex}
              onSelectRound={handleSelectRound}
            />

            <ReplayFinaleSection
              match={match}
              champion={champion}
              judgePersonaName={judgePersona.name}
              isFinaleVisible={isFinaleVisible}
              unmaskResult={unmaskResult}
              onUnmasked={handleUnmasked}
            />
          </div>
        </StageFrame>
      </main>
    </StageThemeProvider>
  );
}
