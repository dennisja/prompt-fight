import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import MatchStageClient from "@/features/match-stage/match-stage-client";
import type { SerializedMatch, SubmitModelGuessesResult } from "@/lib/matches";

import ModelGuessBoard from "../model-guess-board";
import UnmaskingCeremony from "../unmasking-ceremony";

function buildCompletedMatch(revealed = false): SerializedMatch {
  return {
    id: "match-complete-1",
    shareSlug: "slug-777",
    mode: "autonomous",
    arenaId: "comedy",
    formatId: "roast-me",
    stageTheme: "arena",
    judgePersonaId: "ruthless-heckler",
    judgeProvider: revealed ? "claude" : null,
    judgeModelId: revealed ? "anthropic/claude-3.5-haiku" : null,
    providersRevealed: revealed,
    topic: "Roast my 47 browser tabs",
    status: "completed",
    totalRounds: 3,
    winnerContestantId: "c1",
    createdAt: "2026-12-15T10:00:00.000Z",
    updatedAt: "2026-12-15T10:00:00.000Z",
    contestants: [
      {
        id: "c1",
        slotIndex: 0,
        mascotId: "velvet-fox",
        displayName: "Velvet Fox",
        provider: revealed ? "openai" : null,
        modelId: revealed ? "openai/gpt-4o-mini" : null,
        totalScore: 28.5,
      },
      {
        id: "c2",
        slotIndex: 1,
        mascotId: "toaster-knight",
        displayName: "Toaster Knight",
        provider: revealed ? "gemini" : null,
        modelId: revealed ? "google/gemini-2.5-flash" : null,
        totalScore: 25.0,
      },
      {
        id: "c3",
        slotIndex: 2,
        mascotId: "neon-pigeon",
        displayName: "Neon Pigeon",
        provider: revealed ? "grok" : null,
        modelId: revealed ? "x-ai/grok-3-mini" : null,
        totalScore: 22.0,
      },
    ],
    rounds: [],
  };
}

function buildSweepResult(
  overrides: Partial<SubmitModelGuessesResult> = {}
): SubmitModelGuessesResult {
  return {
    matchId: "match-complete-1",
    isSkipped: false,
    alreadyGuessed: false,
    correctCount: 3,
    totalCount: 3,
    breakdown: [
      {
        contestantId: "c1",
        slotIndex: 0,
        mascotId: "velvet-fox",
        displayName: "Velvet Fox",
        guessedProvider: "openai",
        actualProvider: "openai",
        actualModelId: "openai/gpt-4o-mini",
        isCorrect: true,
      },
      {
        contestantId: "c2",
        slotIndex: 1,
        mascotId: "toaster-knight",
        displayName: "Toaster Knight",
        guessedProvider: "gemini",
        actualProvider: "gemini",
        actualModelId: "google/gemini-2.5-flash",
        isCorrect: true,
      },
      {
        contestantId: "c3",
        slotIndex: 2,
        mascotId: "neon-pigeon",
        displayName: "Neon Pigeon",
        guessedProvider: "grok",
        actualProvider: "grok",
        actualModelId: "x-ai/grok-3-mini",
        isCorrect: true,
      },
    ],
    judge: {
      judgeProvider: "claude",
      judgeModelId: "anthropic/claude-3.5-haiku",
    },
    detectiveBonus: { awarded: true, balance: 4 },
    match: buildCompletedMatch(true),
    ...overrides,
  };
}

describe("ModelGuessBoard and UnmaskingCeremony flow", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should enforce unique provider assignment, deduce the 4th-provider Judge, and submit guesses", async () => {
    const user = userEvent.setup();
    const match = buildCompletedMatch(false);
    const onUnmasked = vi.fn();
    const expectedResult = buildSweepResult();

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify(expectedResult), { status: 200 })
      );

    render(
      <ModelGuessBoard
        matchId={match.id}
        contestants={match.contestants}
        judgePersonaName="Vex the Heckler"
        onUnmasked={onUnmasked}
      />
    );

    const submitButton = screen.getByRole("button", {
      name: "Lock In Guesses & Unmask",
    });
    expect(submitButton).toBeDisabled();

    const foxGroup = screen.getByRole("group", {
      name: "Choose model provider for Velvet Fox",
    });
    const knightGroup = screen.getByRole("group", {
      name: "Choose model provider for Toaster Knight",
    });
    const pigeonGroup = screen.getByRole("group", {
      name: "Choose model provider for Neon Pigeon",
    });

    // Assigning OpenAI to Toaster Knight after Velvet Fox moves the chip cleanly.
    await user.click(within(foxGroup).getByRole("button", { name: "OpenAI" }));
    await user.click(
      within(knightGroup).getByRole("button", { name: "OpenAI" })
    );
    expect(
      within(foxGroup).getByRole("button", { name: "OpenAI" })
    ).toHaveAttribute("aria-pressed", "false");
    expect(
      within(knightGroup).getByRole("button", { name: "OpenAI" })
    ).toHaveAttribute("aria-pressed", "true");

    // Assign all 3 uniquely -> Claude is left over as the suspected Judge!
    await user.click(within(foxGroup).getByRole("button", { name: "OpenAI" }));
    await user.click(
      within(knightGroup).getByRole("button", { name: "Gemini" })
    );
    await user.click(within(pigeonGroup).getByRole("button", { name: "Grok" }));

    expect(screen.getByTestId("suspected-judge-badge")).toHaveTextContent(
      "Claude"
    );
    expect(submitButton).toBeEnabled();

    await user.click(submitButton);

    expect(fetchSpy).toHaveBeenCalledWith(
      `/api/matches/${match.id}/guesses`,
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          guesses: { c1: "openai", c2: "gemini", c3: "grok" },
        }),
      })
    );
    expect(onUnmasked).toHaveBeenCalledWith(expectedResult);
  });

  it("should render UnmaskingCeremony with Model Detective bonus badge, Judge card, and replay link copy", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    render(
      <UnmaskingCeremony
        result={buildSweepResult()}
        shareSlug="slug-777"
        judgePersonaName="Vex the Heckler"
      />
    );

    expect(screen.getByTestId("unmasking-score-badge")).toHaveTextContent(
      "3/3 — MODEL DETECTIVE! +1 Bonus Credit"
    );
    expect(screen.getByText("OpenAI")).toBeInTheDocument();
    expect(screen.getByText("Model: openai/gpt-4o-mini")).toBeInTheDocument();
    expect(screen.getByTestId("unmasked-judge-card")).toHaveTextContent(
      "Anthropic Claude"
    );
    expect(screen.getByTestId("unmasked-judge-card")).toHaveTextContent(
      "anthropic/claude-3.5-haiku"
    );

    await user.click(
      screen.getByRole("button", { name: "Copy Shareable Replay Link" })
    );
    expect(writeText).toHaveBeenCalledWith(
      expect.stringContaining("/replay/slug-777")
    );
    expect(
      screen.getByRole("button", { name: "Replay Link Copied!" })
    ).toBeInTheDocument();
  });

  it("should transition MatchStageClient from ModelGuessBoard to UnmaskingCeremony and reveal ContestantSlot pills on skip", async () => {
    const user = userEvent.setup();
    const skippedResult = buildSweepResult({
      isSkipped: true,
      correctCount: 0,
      detectiveBonus: { awarded: false },
      breakdown: buildSweepResult().breakdown.map((b) => ({
        ...b,
        guessedProvider: null,
        isCorrect: false,
      })),
    });

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify(skippedResult), { status: 200 })
    );

    render(<MatchStageClient initialMatch={buildCompletedMatch(false)} />);

    expect(screen.queryAllByTestId("unmasked-provider-pill")).toHaveLength(0);
    expect(
      screen.getByText("Guess Which Model Is Behind Each Mask")
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Skip straight to reveal" })
    );

    expect(
      await screen.findByText("The True Models Behind the Masks")
    ).toBeInTheDocument();
    expect(screen.getAllByTestId("unmasked-provider-pill")).toHaveLength(3);
  });
});
