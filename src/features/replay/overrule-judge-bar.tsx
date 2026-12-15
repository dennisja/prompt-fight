"use client";

import { useState } from "react";

import type {
  RoundOverruleStats,
  SerializedContestant,
  SubmitJudgeOverruleResult,
} from "@/lib/matches";
import { Badge, Button, Card } from "@/ui";
import { AlertCircle, Check, Crown, Users } from "@/ui/icons";

const TEXT = {
  sectionLabel: "Overrule the Judge",
  eyebrow: "Judge vs. Crowd",
  questionWithWinner: (winnerName: string) =>
    `Judge picked ${winnerName} — did they get it right?`,
  questionFallback: "Who deserved to win this round?",
  crowdAgreed: (percent: number, totalVotes: number) =>
    `Crowd Agreed: ${percent}% (${totalVotes} ${totalVotes === 1 ? "vote" : "votes"})`,
  noVotesYet: "No crowd votes yet — tap a mascot to weigh in",
  voteCount: (count: number) => `${count}`,
  judgePickTag: "Judge Pick",
  yourPickNotice: (contestantName: string, agreed: boolean) =>
    agreed
      ? `You backed the Judge (${contestantName}).`
      : `You overruled the Judge for ${contestantName}!`,
  fallbackError: "Could not record your vote. Please try again.",
  networkError: "Network error — please check your connection and retry.",
} as const;

async function readOverruleErrorMessage(
  response: Response,
  fallback: string
): Promise<string> {
  try {
    const data = (await response.json()) as { error?: unknown };
    return typeof data.error === "string" && data.error.trim().length > 0
      ? data.error
      : fallback;
  } catch {
    return fallback;
  }
}

export type OverruleJudgeBarProps = {
  matchId: string;
  roundId: string;
  contestants: readonly SerializedContestant[];
  judgeWinnerContestantId: string | null;
  judgeWinnerName: string | null;
  stats: RoundOverruleStats;
  onStatsChange: (nextStats: RoundOverruleStats) => void;
};

/**
 * 1-tap crowd overrule bar rendered beneath each AI-judged replay round,
 * letting visitors agree with or overrule the AI Judge and see live stats.
 */
export default function OverruleJudgeBar({
  matchId,
  roundId,
  contestants,
  judgeWinnerContestantId,
  judgeWinnerName,
  stats,
  onStatsChange,
}: OverruleJudgeBarProps) {
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleVote(pickedContestantId: string): Promise<void> {
    setSubmittingId(pickedContestantId);
    setErrorMessage(null);
    try {
      const response = await fetch(`/api/matches/${matchId}/overrule`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roundId, pickedContestantId }),
      });
      if (!response.ok) {
        const message = await readOverruleErrorMessage(
          response,
          TEXT.fallbackError
        );
        setErrorMessage(message);
        return;
      }

      const result = (await response.json()) as SubmitJudgeOverruleResult;
      onStatsChange({
        roundId: result.roundId,
        totalVotes: result.totalVotes,
        agreedVotes: result.agreedVotes,
        agreementPercent: result.agreementPercent,
        votesByContestantId: result.votesByContestantId,
        viewerPickContestantId: result.viewerPickContestantId,
      });
    } catch {
      setErrorMessage(TEXT.networkError);
    } finally {
      setSubmittingId(null);
    }
  }

  const pickedContestant = stats.viewerPickContestantId
    ? (contestants.find((c) => c.id === stats.viewerPickContestantId) ?? null)
    : null;
  const didViewerAgree =
    pickedContestant !== null &&
    pickedContestant.id === judgeWinnerContestantId;

  return (
    <Card
      as="section"
      variant="elevated"
      padding="md"
      aria-label={TEXT.sectionLabel}
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <Badge
            variant="accent"
            size="sm"
            icon={<Users className="h-3.5 w-3.5" aria-hidden="true" />}
            className="w-fit"
          >
            {TEXT.eyebrow}
          </Badge>
          <h3 className="font-[family-name:var(--pf-font-display)] text-lg font-black text-[var(--pf-ink)]">
            {judgeWinnerName
              ? TEXT.questionWithWinner(judgeWinnerName)
              : TEXT.questionFallback}
          </h3>
        </div>

        <Badge
          variant={stats.totalVotes > 0 ? "gold" : "neutral"}
          size="md"
          data-testid="crowd-agreement-badge"
        >
          {stats.totalVotes > 0 && stats.agreementPercent !== null
            ? TEXT.crowdAgreed(stats.agreementPercent, stats.totalVotes)
            : TEXT.noVotesYet}
        </Badge>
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

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {contestants.map((contestant) => {
          const isPicked = stats.viewerPickContestantId === contestant.id;
          const isJudgePick = judgeWinnerContestantId === contestant.id;
          const count = stats.votesByContestantId[contestant.id] ?? 0;

          return (
            <Button
              key={contestant.id}
              variant={isPicked ? "primary" : "secondary"}
              size="md"
              disabled={submittingId !== null}
              isLoading={submittingId === contestant.id}
              aria-pressed={isPicked}
              onClick={() => void handleVote(contestant.id)}
              className="justify-between"
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                {isPicked ? (
                  <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : isJudgePick ? (
                  <Crown className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : null}
                <span className="truncate">{contestant.displayName}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                {isJudgePick ? (
                  <Badge variant="gold" size="sm">
                    {TEXT.judgePickTag}
                  </Badge>
                ) : null}
                <Badge
                  variant={isPicked ? "neutral" : "accent"}
                  size="sm"
                  data-testid={`overrule-count-${contestant.id}`}
                >
                  {TEXT.voteCount(count)}
                </Badge>
              </span>
            </Button>
          );
        })}
      </div>

      {pickedContestant ? (
        <p className="text-xs font-semibold text-[var(--pf-muted)]">
          {TEXT.yourPickNotice(pickedContestant.displayName, didViewerAgree)}
        </p>
      ) : null}
    </Card>
  );
}
