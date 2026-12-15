import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import type {
  RoundOverruleStats,
  SerializedMatch,
  SubmitJudgeOverruleResult,
  SubmitModelGuessesResult,
} from "@/lib/matches";

import ReplayTheater from "../replay-theater";

function buildReplayMatch(revealed = false): SerializedMatch {
  return {
    id: "match-replay-1",
    shareSlug: "replay-slug-1",
    mode: "autonomous",
    arenaId: "comedy",
    formatId: "roast-me",
    stageTheme: "neon",
    judgePersonaId: "ruthless-heckler",
    judgeProvider: revealed ? "claude" : null,
    judgeModelId: revealed ? "anthropic/claude-3.5-haiku" : null,
    providersRevealed: revealed,
    topic: "Roast my 47 browser tabs",
    status: "completed",
    totalRounds: 2,
    winnerContestantId: "c1",
    createdAt: "2026-12-15T10:00:00.000Z",
    updatedAt: "2026-12-15T10:05:00.000Z",
    contestants: [
      {
        id: "c1",
        slotIndex: 0,
        mascotId: "velvet-fox",
        displayName: "Velvet Fox",
        provider: revealed ? "openai" : null,
        modelId: revealed ? "openai/gpt-4o-mini" : null,
        totalScore: 18.5,
      },
      {
        id: "c2",
        slotIndex: 1,
        mascotId: "toaster-knight",
        displayName: "Toaster Knight",
        provider: revealed ? "gemini" : null,
        modelId: revealed ? "google/gemini-2.5-flash" : null,
        totalScore: 16.0,
      },
      {
        id: "c3",
        slotIndex: 2,
        mascotId: "neon-pigeon",
        displayName: "Neon Pigeon",
        provider: revealed ? "grok" : null,
        modelId: revealed ? "x-ai/grok-3-mini" : null,
        totalScore: 15.0,
      },
    ],
    rounds: [
      {
        id: "r1",
        roundNumber: 1,
        prompt: "Roast my 47 browser tabs",
        status: "judged",
        judgeDecision: "c1",
        judgeSummary: "Velvet Fox landed the sharpest punchline.",
        nextPromptSuggestion: null,
        createdAt: "2026-12-15T10:01:00.000Z",
        responses: [
          {
            id: "resp-1",
            roundId: "r1",
            contestantId: "c1",
            content: "Your RAM is filing for emancipation.",
            wordCount: 6,
            isRefusalFallback: false,
            aiScore: 9.5,
            aiNotes: "Sharp closer.",
            isRoundWinner: true,
            createdAt: "2026-12-15T10:01:05.000Z",
          },
          {
            id: "resp-2",
            roundId: "r1",
            contestantId: "c2",
            content: "Chrome just requested hazard pay.",
            wordCount: 5,
            isRefusalFallback: false,
            aiScore: 8.0,
            aiNotes: "Nice timing.",
            isRoundWinner: false,
            createdAt: "2026-12-15T10:01:05.000Z",
          },
          {
            id: "resp-3",
            roundId: "r1",
            contestantId: "c3",
            content: "Half of those tabs are from 2022.",
            wordCount: 7,
            isRefusalFallback: false,
            aiScore: 7.5,
            aiNotes: "Relatable.",
            isRoundWinner: false,
            createdAt: "2026-12-15T10:01:05.000Z",
          },
        ],
        humanJudgments: [],
      },
      {
        id: "r2",
        roundNumber: 2,
        prompt: "Double down on the tab hoarding",
        status: "judged",
        judgeDecision: "c1",
        judgeSummary: "Velvet Fox sealed the crown.",
        nextPromptSuggestion: null,
        createdAt: "2026-12-15T10:03:00.000Z",
        responses: [
          {
            id: "resp-4",
            roundId: "r2",
            contestantId: "c1",
            content: "Your bookmark bar is just a museum of denial.",
            wordCount: 9,
            isRefusalFallback: false,
            aiScore: 9.0,
            aiNotes: "Mic drop.",
            isRoundWinner: true,
            createdAt: "2026-12-15T10:03:05.000Z",
          },
          {
            id: "resp-5",
            roundId: "r2",
            contestantId: "c2",
            content: "Even your laptop fan is sighing.",
            wordCount: 6,
            isRefusalFallback: false,
            aiScore: 8.0,
            aiNotes: "Good follow-up.",
            isRoundWinner: false,
            createdAt: "2026-12-15T10:03:05.000Z",
          },
          {
            id: "resp-6",
            roundId: "r2",
            contestantId: "c3",
            content: "Closing one tab counts as cardio now.",
            wordCount: 7,
            isRefusalFallback: false,
            aiScore: 7.5,
            aiNotes: "Clever.",
            isRoundWinner: false,
            createdAt: "2026-12-15T10:03:05.000Z",
          },
        ],
        humanJudgments: [],
      },
    ],
  };
}

function buildInitialStats(): Record<string, RoundOverruleStats> {
  return {
    r1: {
      roundId: "r1",
      totalVotes: 3,
      agreedVotes: 2,
      agreementPercent: 67,
      votesByContestantId: { c1: 2, c2: 1 },
      viewerPickContestantId: null,
    },
    r2: {
      roundId: "r2",
      totalVotes: 0,
      agreedVotes: 0,
      agreementPercent: null,
      votesByContestantId: {},
      viewerPickContestantId: null,
    },
  };
}

describe("ReplayTheater", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should render in the match's saved stage theme, record 1-tap overrule votes, walk rounds, and unmask the finale", async () => {
    const user = userEvent.setup();
    const overruleResponse: SubmitJudgeOverruleResult = {
      matchId: "match-replay-1",
      roundId: "r1",
      totalVotes: 4,
      agreedVotes: 2,
      agreementPercent: 50,
      votesByContestantId: { c1: 2, c2: 2 },
      viewerPickContestantId: "c2",
      agreedWithJudge: false,
    };
    const guessResponse: SubmitModelGuessesResult = {
      matchId: "match-replay-1",
      isSkipped: true,
      alreadyGuessed: false,
      correctCount: 0,
      totalCount: 3,
      breakdown: [
        {
          contestantId: "c1",
          slotIndex: 0,
          mascotId: "velvet-fox",
          displayName: "Velvet Fox",
          guessedProvider: null,
          actualProvider: "openai",
          actualModelId: "openai/gpt-4o-mini",
          isCorrect: false,
        },
        {
          contestantId: "c2",
          slotIndex: 1,
          mascotId: "toaster-knight",
          displayName: "Toaster Knight",
          guessedProvider: null,
          actualProvider: "gemini",
          actualModelId: "google/gemini-2.5-flash",
          isCorrect: false,
        },
        {
          contestantId: "c3",
          slotIndex: 2,
          mascotId: "neon-pigeon",
          displayName: "Neon Pigeon",
          guessedProvider: null,
          actualProvider: "grok",
          actualModelId: "x-ai/grok-3-mini",
          isCorrect: false,
        },
      ],
      judge: {
        judgeProvider: "claude",
        judgeModelId: "anthropic/claude-3.5-haiku",
      },
      detectiveBonus: { awarded: false },
      match: buildReplayMatch(true),
    };

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify(overruleResponse), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(guessResponse), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      );

    const { container } = render(
      <ReplayTheater
        initialMatch={buildReplayMatch(false)}
        initialOverruleStats={buildInitialStats()}
      />
    );

    expect(container.querySelector('[data-stage-theme="neon"]')).not.toBeNull();
    expect(
      screen.getByText("Judge picked Velvet Fox — did they get it right?")
    ).toBeInTheDocument();
    expect(screen.getByTestId("crowd-agreement-badge")).toHaveTextContent(
      "Crowd Agreed: 67% (3 votes)"
    );

    // 1-tap overrule vote updates live Judge vs. Crowd stats.
    const overruleSection = screen.getByRole("region", {
      name: "Overrule the Judge",
    });
    await user.click(
      within(overruleSection).getByRole("button", { name: /Toaster Knight/i })
    );

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "/api/matches/match-replay-1/overrule",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ roundId: "r1", pickedContestantId: "c2" }),
      })
    );
    expect(screen.getByTestId("crowd-agreement-badge")).toHaveTextContent(
      "Crowd Agreed: 50% (4 votes)"
    );
    expect(screen.getByTestId("overrule-count-c2")).toHaveTextContent("2");

    // Step to Round 2 via Next Round button and reveal the Guess-the-Models board.
    await user.click(screen.getByRole("button", { name: "Next Round" }));
    expect(
      screen.getByText("Your bookmark bar is just a museum of denial.")
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Guess Which Model Is Which" })
    ).toBeInTheDocument();

    // Unmask the finale and verify CTA link.
    await user.click(
      screen.getByRole("button", { name: "Skip straight to reveal" })
    );
    expect(
      screen.getByRole("region", { name: "Unmasking Ceremony" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Start Your Own PromptFight" })
    ).toHaveAttribute("href", "/play/new");
  });
});
