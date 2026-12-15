import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { SerializedMatch, SerializedMatchRound } from "@/lib/matches";

import {
  createInitialMatchStageState,
  deriveMatchStagePhase,
  matchStageReducer,
  useMatchController,
} from "../use-match-controller";

function buildContestants() {
  return [
    {
      id: "c1",
      slotIndex: 0,
      mascotId: "velvet-fox",
      displayName: "Velvet Fox",
      provider: null,
      modelId: null,
      totalScore: 0,
    },
    {
      id: "c2",
      slotIndex: 1,
      mascotId: "toaster-knight",
      displayName: "Toaster Knight",
      provider: null,
      modelId: null,
      totalScore: 0,
    },
    {
      id: "c3",
      slotIndex: 2,
      mascotId: "neon-pigeon",
      displayName: "Neon Pigeon",
      provider: null,
      modelId: null,
      totalScore: 0,
    },
  ];
}

function buildRound(
  roundNumber: number,
  overrides: Partial<SerializedMatchRound> = {}
): SerializedMatchRound {
  const id = `r${roundNumber}`;
  return {
    id,
    roundNumber,
    prompt: `Prompt for round ${roundNumber}`,
    status: "completed",
    judgeDecision: "continue_topic",
    judgeSummary: `Judge banter for round ${roundNumber}.`,
    nextPromptSuggestion: null,
    createdAt: "2026-12-15T10:00:00.000Z",
    responses: [
      {
        id: `${id}-resp-1`,
        roundId: id,
        contestantId: "c1",
        content: "Velvet Fox zinger",
        wordCount: 3,
        isRefusalFallback: false,
        aiScore: 9.2,
        aiNotes: "Crisp timing.",
        isRoundWinner: true,
        createdAt: "2026-12-15T10:00:00.000Z",
      },
      {
        id: `${id}-resp-2`,
        roundId: id,
        contestantId: "c2",
        content: "Toaster Knight comeback",
        wordCount: 3,
        isRefusalFallback: false,
        aiScore: 8.1,
        aiNotes: "Solid burn.",
        isRoundWinner: false,
        createdAt: "2026-12-15T10:00:00.000Z",
      },
      {
        id: `${id}-resp-3`,
        roundId: id,
        contestantId: "c3",
        content: "Neon Pigeon riff",
        wordCount: 3,
        isRefusalFallback: false,
        aiScore: 7.4,
        aiNotes: "Chaotic energy.",
        isRoundWinner: false,
        createdAt: "2026-12-15T10:00:00.000Z",
      },
    ],
    humanJudgments: [],
    ...overrides,
  };
}

function buildMatch(overrides: Partial<SerializedMatch> = {}): SerializedMatch {
  return {
    id: "match-1",
    shareSlug: "slug-1",
    mode: "autonomous",
    arenaId: "comedy",
    formatId: "roast-me",
    stageTheme: "arena",
    judgePersonaId: "ruthless-heckler",
    judgeProvider: null,
    judgeModelId: null,
    providersRevealed: false,
    topic: "Roast my 47 browser tabs",
    status: "in_progress",
    totalRounds: 3,
    winnerContestantId: null,
    createdAt: "2026-12-15T10:00:00.000Z",
    updatedAt: "2026-12-15T10:00:00.000Z",
    contestants: buildContestants(),
    rounds: [],
    ...overrides,
  };
}

describe("matchStageReducer", () => {
  it("should derive initial phases accurately across match states", () => {
    expect(deriveMatchStagePhase(buildMatch())).toBe("ready");
    expect(
      deriveMatchStagePhase(
        buildMatch({
          mode: "human_judge",
          rounds: [buildRound(1, { status: "awaiting_human_judge" })],
        })
      )
    ).toBe("awaiting_human_judge");
    expect(deriveMatchStagePhase(buildMatch({ rounds: [buildRound(1)] }))).toBe(
      "round_verdict"
    );
    expect(
      deriveMatchStagePhase(
        buildMatch({ status: "completed", rounds: [buildRound(1)] })
      )
    ).toBe("completed");
  });

  it("should advance activeRoundIndex, track animatedRoundId, and clamp SELECT_ROUND", () => {
    const initial = createInitialMatchStageState(buildMatch(), 1);
    const generating = matchStageReducer(initial, {
      type: "START_ROUND_REQUEST",
    });
    expect(generating.phase).toBe("generating");
    expect(generating.isSubmitting).toBe(true);

    const r1 = buildRound(1);
    const r2 = buildRound(2);
    const afterR1 = matchStageReducer(generating, {
      type: "START_ROUND_SUCCESS",
      match: buildMatch({ rounds: [r1] }),
      round: r1,
    });
    expect(afterR1.activeRoundIndex).toBe(0);
    expect(afterR1.animatedRoundId).toBe("r1");
    expect(afterR1.phase).toBe("round_verdict");

    const afterR2 = matchStageReducer(afterR1, {
      type: "START_ROUND_SUCCESS",
      match: buildMatch({ rounds: [r1, r2] }),
      round: r2,
    });
    expect(afterR2.activeRoundIndex).toBe(1);
    expect(afterR2.animatedRoundId).toBe("r2");

    const inspected = matchStageReducer(afterR2, {
      type: "SELECT_ROUND",
      index: 0,
    });
    expect(inspected.activeRoundIndex).toBe(0);
    expect(inspected.animatedRoundId).toBeNull();

    const clamped = matchStageReducer(inspected, {
      type: "SELECT_ROUND",
      index: 99,
    });
    expect(clamped.activeRoundIndex).toBe(1);
  });

  it("should update mode2JudgedRoundsCount and earn-back grant celebration on judgment success", () => {
    const r1 = buildRound(1, { status: "awaiting_human_judge" });
    const initial = createInitialMatchStageState(
      buildMatch({ mode: "human_judge", rounds: [r1] }),
      2
    );

    const updated = matchStageReducer(initial, {
      type: "SUBMIT_JUDGMENT_SUCCESS",
      match: buildMatch({
        mode: "human_judge",
        rounds: [buildRound(1, { status: "completed" })],
      }),
      earnBack: {
        isApplied: true,
        balance: 4,
        judgedRoundsCount: 3,
        hasEarnedCredit: true,
        progress: 0,
      },
      roundNumber: 1,
    });

    expect(updated.phase).toBe("round_verdict");
    expect(updated.mode2JudgedRoundsCount).toBe(3);
    expect(updated.lastEarnBackGrant).toEqual({
      balance: 4,
      judgedRoundsCount: 3,
      roundNumber: 1,
    });
  });
});

describe("useMatchController", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should triggerNextRound via POST /api/matches/:id/rounds and handle errors", async () => {
    const r1 = buildRound(1);
    const updatedMatch = buildMatch({ rounds: [r1] });
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ match: updatedMatch, round: r1 }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: "Round limit reached" }), {
          status: 409,
          headers: { "Content-Type": "application/json" },
        })
      );

    const { result } = renderHook(() =>
      useMatchController({ initialMatch: buildMatch() })
    );

    let ok = false;
    await act(async () => {
      ok = await result.current.triggerNextRound();
    });

    expect(ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/matches/match-1/rounds",
      expect.objectContaining({ method: "POST" })
    );
    expect(result.current.activeRound?.id).toBe("r1");
    expect(result.current.nextRoundNumber).toBe(2);

    await act(async () => {
      ok = await result.current.triggerNextRound();
    });

    expect(ok).toBe(false);
    expect(result.current.state.errorMessage).toBe("Round limit reached");

    act(() => {
      result.current.clearError();
    });
    expect(result.current.state.errorMessage).toBeNull();
  });

  it("should submitJudgment via POST /api/matches/:id/judge and update earn-back state", async () => {
    const awaitingRound = buildRound(1, { status: "awaiting_human_judge" });
    const completedRound = buildRound(1, { status: "completed" });
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          match: buildMatch({
            mode: "human_judge",
            rounds: [completedRound],
          }),
          earnBack: {
            isApplied: true,
            balance: 3,
            judgedRoundsCount: 1,
            hasEarnedCredit: false,
            progress: 1,
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const { result } = renderHook(() =>
      useMatchController({
        initialMatch: buildMatch({
          mode: "human_judge",
          rounds: [awaitingRound],
        }),
        initialMode2JudgedRoundsCount: 0,
      })
    );

    let ok = false;
    await act(async () => {
      ok = await result.current.submitJudgment({
        roundId: "r1",
        winnerContestantId: "c1",
        whyTags: ["clever", "savage"],
        comment: "Sharpest closer.",
      });
    });

    expect(ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/matches/match-1/judge",
      expect.objectContaining({ method: "POST" })
    );
    expect(result.current.state.mode2JudgedRoundsCount).toBe(1);
    expect(result.current.state.phase).toBe("round_verdict");
  });
});
