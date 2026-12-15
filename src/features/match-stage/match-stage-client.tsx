"use client";

import { useState } from "react";

import ModelGuessBoard from "@/features/unmasking/model-guess-board";
import UnmaskingCeremony from "@/features/unmasking/unmasking-ceremony";
import {
  getArenaFormat,
  getArenaPack,
  getJudgePersona,
  type ArenaId,
  type FormatId,
  type JudgePersonaId,
} from "@/lib/arenas";
import type {
  SerializedContestant,
  SerializedMatch,
  SerializedMatchRound,
  SubmitModelGuessesResult,
} from "@/lib/matches";
import {
  Badge,
  Button,
  Card,
  DEFAULT_STAGE_THEME,
  isStageThemeId,
  StageFrame,
  StageThemePicker,
  StageThemeProvider,
  Tabs,
  type StageThemeId,
  type TabItem,
} from "@/ui";
import { AlertCircle, Mic, Users, X } from "@/ui/icons";

import MatchPodiumSummary from "./match-podium-summary";
import MatchStageActionPanel from "./match-stage-action-panel";
import MatchStageGrid from "./match-stage-grid";
import { useMatchController } from "./use-match-controller";

const TEXT = {
  mode1Badge: "Mode 1 · AI Judge",
  mode2Badge: "Mode 2 · Human Judge",
  arenaLabel: (arenaName: string, formatName: string) =>
    `${arenaName} · ${formatName}`,
  roundTabLabel: (roundNumber: number) => `Round ${roundNumber}`,
  roundTabsAriaLabel: "Match rounds",
  readyRoundLabel: (totalRounds: number) => `Ready · ${totalRounds} Rounds`,
  dismissError: "Dismiss error",
} as const;

function resolveStageTheme(rawTheme: string): StageThemeId {
  return isStageThemeId(rawTheme) ? rawTheme : DEFAULT_STAGE_THEME;
}

function findRoundWinner(
  contestants: readonly SerializedContestant[],
  round: SerializedMatchRound | null
): SerializedContestant | null {
  const winnerId = round?.responses.find(
    (item) => item.isRoundWinner
  )?.contestantId;
  return winnerId ? (contestants.find((c) => c.id === winnerId) ?? null) : null;
}

export type MatchStageClientProps = {
  initialMatch: SerializedMatch;
  initialMode2JudgedRoundsCount?: number;
};

/**
 * Interactive live theatrical match stage supporting both Mode 1 (AI Judge)
 * and Mode 2 (Human Judge + earn-back) across all three Stage Themes.
 */
export default function MatchStageClient({
  initialMatch,
  initialMode2JudgedRoundsCount = 0,
}: MatchStageClientProps) {
  const {
    state,
    activeRound,
    isViewingLatestRound,
    hasNextRound,
    nextRoundNumber,
    triggerNextRound,
    submitJudgment,
    selectRound,
    revealUnmaskedMatch,
    clearError,
  } = useMatchController({ initialMatch, initialMode2JudgedRoundsCount });
  const [unmaskResult, setUnmaskResult] =
    useState<SubmitModelGuessesResult | null>(null);

  function handleUnmasked(result: SubmitModelGuessesResult): void {
    setUnmaskResult(result);
    revealUnmaskedMatch(result.match);
  }

  const { match } = state;
  const arena = getArenaPack(match.arenaId as ArenaId);
  const format = getArenaFormat(match.formatId as FormatId);
  const judgePersona = getJudgePersona(match.judgePersonaId as JudgePersonaId);
  const roundWinner = findRoundWinner(match.contestants, activeRound);
  const isMode2 = match.mode === "human_judge";

  const roundTabs: TabItem<string>[] = match.rounds.map((round, index) => ({
    id: String(index),
    label: TEXT.roundTabLabel(round.roundNumber),
  }));

  const nextRoundHandler =
    state.phase === "ready" || (isViewingLatestRound && hasNextRound)
      ? () => void triggerNextRound()
      : undefined;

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
          roundLabel={
            activeRound ? undefined : TEXT.readyRoundLabel(match.totalRounds)
          }
          headerActions={
            <>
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
            {match.rounds.length > 1 ? (
              <Tabs
                items={roundTabs}
                value={String(state.activeRoundIndex)}
                ariaLabel={TEXT.roundTabsAriaLabel}
                onValueChange={(nextValue) => selectRound(Number(nextValue))}
              />
            ) : null}

            {state.errorMessage ? (
              <Card
                variant="subtle"
                padding="sm"
                role="alert"
                className="flex items-center justify-between gap-3 border-[color:var(--pf-danger)]"
              >
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--pf-danger)]">
                  <AlertCircle
                    className="h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  {state.errorMessage}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  iconOnly
                  aria-label={TEXT.dismissError}
                  onClick={clearError}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Card>
            ) : null}

            <MatchStageGrid
              match={match}
              activeRound={activeRound}
              animatedRoundId={state.animatedRoundId}
              phase={state.phase}
              judgePersona={judgePersona}
            />

            <MatchStageActionPanel
              match={match}
              activeRound={activeRound}
              roundWinner={roundWinner}
              judgePersona={judgePersona}
              whyStamps={format.whyStamps}
              phase={state.phase}
              isSubmitting={state.isSubmitting}
              isViewingLatestRound={isViewingLatestRound}
              nextRoundNumber={nextRoundNumber}
              mode2JudgedRoundsCount={state.mode2JudgedRoundsCount}
              lastEarnBackGrant={state.lastEarnBackGrant}
              onStartNextRound={nextRoundHandler}
              onSubmitJudgment={submitJudgment}
            />

            {match.status === "completed" ? (
              <MatchPodiumSummary
                match={match}
                mode2JudgedRoundsCount={state.mode2JudgedRoundsCount}
                lastEarnBackGrant={state.lastEarnBackGrant}
                unmaskingSlot={
                  <div data-testid="unmasking-ceremony-slot">
                    {unmaskResult ? (
                      <UnmaskingCeremony
                        result={unmaskResult}
                        shareSlug={match.shareSlug}
                        judgePersonaName={judgePersona.name}
                      />
                    ) : (
                      <ModelGuessBoard
                        matchId={match.id}
                        contestants={match.contestants}
                        judgePersonaName={judgePersona.name}
                        onUnmasked={handleUnmasked}
                      />
                    )}
                  </div>
                }
              />
            ) : null}
          </div>
        </StageFrame>
      </main>
    </StageThemeProvider>
  );
}
