import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { SerializedMatch, SerializedMatchRound } from "@/lib/matches";

import MatchStageClient from "../match-stage-client";

function buildContestants(scores: [number, number, number] = [0, 0, 0]) {
  return [
    {
      id: "c1",
      slotIndex: 0,
      mascotId: "velvet-fox",
      displayName: "Velvet Fox",
      provider: null,
      modelId: null,
      totalScore: scores[0],
    },
    {
      id: "c2",
      slotIndex: 1,
      mascotId: "toaster-knight",
      displayName: "Toaster Knight",
      provider: null,
      modelId: null,
      totalScore: scores[1],
    },
    {
      id: "c3",
      slotIndex: 2,
      mascotId: "neon-pigeon",
      displayName: "Neon Pigeon",
      provider: null,
      modelId: null,
      totalScore: scores[2],
    },
  ];
}

function buildMode1Round(
  roundNumber: number,
  decision: "continue_topic" | "new_prompt",
  nextPromptSuggestion: string | null = null
): SerializedMatchRound {
  const id = `r${roundNumber}`;
  return {
    id,
    roundNumber,
    prompt:
      roundNumber === 3
        ? "Curveball: Roast my alarm clock snooze habit"
        : "Roast my 47 browser tabs",
    status: "completed",
    judgeDecision: decision,
    judgeSummary: `Vex verdict for round ${roundNumber}: surgical burn.`,
    nextPromptSuggestion,
    createdAt: "2026-12-15T10:00:00.000Z",
    responses: [
      {
        id: `${id}-1`,
        roundId: id,
        contestantId: "c1",
        content: `Velvet Fox line for round ${roundNumber}.`,
        wordCount: 6,
        isRefusalFallback: false,
        aiScore: 9.6,
        aiNotes: "Mic-drop closer.",
        isRoundWinner: true,
        createdAt: "2026-12-15T10:00:00.000Z",
      },
      {
        id: `${id}-2`,
        roundId: id,
        contestantId: "c2",
        content: `Toaster Knight line for round ${roundNumber}.`,
        wordCount: 6,
        isRefusalFallback: false,
        aiScore: 8.2,
        aiNotes: "Crisp delivery.",
        isRoundWinner: false,
        createdAt: "2026-12-15T10:00:00.000Z",
      },
      {
        id: `${id}-3`,
        roundId: id,
        contestantId: "c3",
        content: `Neon Pigeon line for round ${roundNumber}.`,
        wordCount: 6,
        isRefusalFallback: false,
        aiScore: 7.5,
        aiNotes: "Wild swing.",
        isRoundWinner: false,
        createdAt: "2026-12-15T10:00:00.000Z",
      },
    ],
    humanJudgments: [],
  };
}

function buildMode2Round(
  roundNumber: number,
  status: "awaiting_human_judge" | "completed"
): SerializedMatchRound {
  const id = `m2-r${roundNumber}`;
  return {
    id,
    roundNumber,
    prompt: `Mode 2 prompt round ${roundNumber}`,
    status,
    judgeDecision: status === "completed" ? "continue_topic" : null,
    judgeSummary: status === "completed" ? "Human judge loved it." : null,
    nextPromptSuggestion: null,
    createdAt: "2026-12-15T10:00:00.000Z",
    responses: [
      {
        id: `${id}-1`,
        roundId: id,
        contestantId: "c1",
        content: `Velvet Fox Mode 2 round ${roundNumber}.`,
        wordCount: 6,
        isRefusalFallback: false,
        aiScore: null,
        aiNotes: null,
        isRoundWinner: status === "completed",
        createdAt: "2026-12-15T10:00:00.000Z",
      },
      {
        id: `${id}-2`,
        roundId: id,
        contestantId: "c2",
        content: `Toaster Knight Mode 2 round ${roundNumber}.`,
        wordCount: 6,
        isRefusalFallback: false,
        aiScore: null,
        aiNotes: null,
        isRoundWinner: false,
        createdAt: "2026-12-15T10:00:00.000Z",
      },
      {
        id: `${id}-3`,
        roundId: id,
        contestantId: "c3",
        content: `Neon Pigeon Mode 2 round ${roundNumber}.`,
        wordCount: 6,
        isRefusalFallback: false,
        aiScore: null,
        aiNotes: null,
        isRoundWinner: false,
        createdAt: "2026-12-15T10:00:00.000Z",
      },
    ],
    humanJudgments:
      status === "completed"
        ? [
            {
              id: `hj-${roundNumber}`,
              roundId: id,
              winnerContestantId: "c1",
              whyTags: ["clever", "savage"],
              comment: "Human judge loved it.",
              createdAt: "2026-12-15T10:00:00.000Z",
            },
          ]
        : [],
  };
}

function buildMatch(overrides: Partial<SerializedMatch> = {}): SerializedMatch {
  return {
    id: "match-live-1",
    shareSlug: "live-slug",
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

describe("MatchStageClient", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should play through a full 3-round Mode 1 match with AI judge banter, escalation banners, and theme switching", async () => {
    const user = userEvent.setup();
    const r1 = buildMode1Round(1, "continue_topic");
    const r2 = buildMode1Round(
      2,
      "new_prompt",
      "Curveball: Roast my alarm clock snooze habit"
    );
    const r3 = buildMode1Round(3, "continue_topic");

    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            match: buildMatch({
              contestants: buildContestants([9.6, 8.2, 7.5]),
              rounds: [r1],
            }),
            round: r1,
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            match: buildMatch({
              contestants: buildContestants([19.2, 16.4, 15.0]),
              rounds: [r1, r2],
            }),
            round: r2,
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            match: buildMatch({
              status: "completed",
              winnerContestantId: "c1",
              contestants: buildContestants([28.8, 24.6, 22.5]),
              rounds: [r1, r2, r3],
            }),
            round: r3,
          }),
          { status: 200 }
        )
      );

    const { container } = render(
      <MatchStageClient initialMatch={buildMatch()} />
    );

    expect(
      container.querySelector("[data-stage-theme='arena']")
    ).toBeInTheDocument();
    expect(screen.getByText("Velvet Fox")).toBeInTheDocument();
    expect(screen.getByText("Toaster Knight")).toBeInTheDocument();
    expect(screen.getByText("Neon Pigeon")).toBeInTheDocument();

    // Switch across Neon and Paper themes live on stage
    await user.click(screen.getByRole("radio", { name: /Neon/i }));
    expect(
      container.querySelector("[data-stage-theme='neon']")
    ).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: /Paper/i }));
    expect(
      container.querySelector("[data-stage-theme='paper']")
    ).toBeInTheDocument();

    // Round 1
    await user.click(screen.getByRole("button", { name: "Start Round 1" }));
    expect(
      await screen.findByText("Vex verdict for round 1: surgical burn.")
    ).toBeInTheDocument();
    expect(screen.getByText("STAYING ON THIS TOPIC")).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: /Score 9\.6 out of 10 — MIC DROP!/i })
    ).toBeInTheDocument();

    // Round 2 (Curveball escalation)
    await user.click(screen.getByRole("button", { name: "Start Round 2" }));
    expect(
      await screen.findByText("CURVEBALL NEW PROMPT!")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Curveball: Roast my alarm clock snooze habit")
    ).toBeInTheDocument();

    // Round 3 -> Match Complete podium
    await user.click(screen.getByRole("button", { name: "Start Round 3" }));
    expect(
      await screen.findByText("Velvet Fox Takes the Crown!")
    ).toBeInTheDocument();
    expect(screen.getByTestId("unmasking-ceremony-slot")).toBeInTheDocument();

    // Inspect prior Round 1 via tabs
    await user.click(screen.getByRole("tab", { name: "Round 1" }));
    expect(
      screen.getByText("Vex verdict for round 1: surgical burn.")
    ).toBeInTheDocument();
  });

  it("should play through a full 3-round Mode 2 match with HumanJudgeDock, ReactionStamps, and 3/3 earn-back celebration", async () => {
    const user = userEvent.setup();
    const r1Awaiting = buildMode2Round(1, "awaiting_human_judge");
    const r1Done = buildMode2Round(1, "completed");
    const r2Awaiting = buildMode2Round(2, "awaiting_human_judge");
    const r2Done = buildMode2Round(2, "completed");
    const r3Awaiting = buildMode2Round(3, "awaiting_human_judge");
    const r3Done = buildMode2Round(3, "completed");

    vi.spyOn(globalThis, "fetch")
      // Round 1 generate
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            match: buildMatch({ mode: "human_judge", rounds: [r1Awaiting] }),
            round: r1Awaiting,
          }),
          { status: 200 }
        )
      )
      // Round 1 judge (1/3)
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            match: buildMatch({
              mode: "human_judge",
              contestants: buildContestants([1, 0, 0]),
              rounds: [r1Done],
            }),
            earnBack: {
              isApplied: true,
              balance: 3,
              judgedRoundsCount: 1,
              hasEarnedCredit: false,
              progress: 1,
            },
          }),
          { status: 200 }
        )
      )
      // Round 2 generate
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            match: buildMatch({
              mode: "human_judge",
              contestants: buildContestants([1, 0, 0]),
              rounds: [r1Done, r2Awaiting],
            }),
            round: r2Awaiting,
          }),
          { status: 200 }
        )
      )
      // Round 2 judge (2/3)
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            match: buildMatch({
              mode: "human_judge",
              contestants: buildContestants([2, 0, 0]),
              rounds: [r1Done, r2Done],
            }),
            earnBack: {
              isApplied: true,
              balance: 3,
              judgedRoundsCount: 2,
              hasEarnedCredit: false,
              progress: 2,
            },
          }),
          { status: 200 }
        )
      )
      // Round 3 generate
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            match: buildMatch({
              mode: "human_judge",
              contestants: buildContestants([2, 0, 0]),
              rounds: [r1Done, r2Done, r3Awaiting],
            }),
            round: r3Awaiting,
          }),
          { status: 200 }
        )
      )
      // Round 3 judge (3/3 -> +1 Fight Credit!)
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            match: buildMatch({
              mode: "human_judge",
              status: "completed",
              winnerContestantId: "c1",
              contestants: buildContestants([3, 0, 0]),
              rounds: [r1Done, r2Done, r3Done],
            }),
            earnBack: {
              isApplied: true,
              balance: 4,
              judgedRoundsCount: 3,
              hasEarnedCredit: true,
              progress: 0,
            },
          }),
          { status: 200 }
        )
      );

    render(
      <MatchStageClient
        initialMatch={buildMatch({ mode: "human_judge" })}
        initialMode2JudgedRoundsCount={0}
      />
    );

    // Start Round 1
    await user.click(screen.getByRole("button", { name: "Start Round 1" }));
    expect(
      await screen.findByText("Crown the Round 1 Winner")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Rounds Judged: 0/3 toward +1 Free Fight Credit")
    ).toBeInTheDocument();

    // Validation check before picking winner/tags
    await user.click(screen.getByRole("button", { name: "Lock In Verdict" }));
    expect(
      screen.getByText("Pick a round winner before locking in your verdict.")
    ).toBeInTheDocument();

    // Judge Round 1
    await user.click(screen.getByRole("radio", { name: "Velvet Fox" }));
    await user.click(screen.getByRole("button", { name: /Clever/i }));
    await user.type(
      screen.getByLabelText("3. Judge's note (optional)"),
      "Human judge loved it."
    );
    await user.click(screen.getByRole("button", { name: "Lock In Verdict" }));

    expect(
      await screen.findByText("Rounds Judged: 1/3 toward +1 Free Fight Credit")
    ).toBeInTheDocument();

    // Round 2
    await user.click(screen.getByRole("button", { name: "Start Round 2" }));
    expect(
      await screen.findByText("Crown the Round 2 Winner")
    ).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "Velvet Fox" }));
    await user.click(screen.getByRole("button", { name: /Savage/i }));
    await user.click(screen.getByRole("button", { name: "Lock In Verdict" }));

    expect(
      await screen.findByText("Rounds Judged: 2/3 toward +1 Free Fight Credit")
    ).toBeInTheDocument();

    // Round 3 -> 3/3 Credit Celebration + Podium
    await user.click(screen.getByRole("button", { name: "Start Round 3" }));
    expect(
      await screen.findByText("Crown the Round 3 Winner")
    ).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "Velvet Fox" }));
    await user.click(screen.getByRole("button", { name: /Clever/i }));
    await user.click(
      screen.getByRole("button", { name: "Lock In Final Verdict" })
    );

    await waitFor(() => {
      expect(
        screen.getAllByText("+1 Fight Credit Earned! Balance: 4 credits").length
      ).toBeGreaterThan(0);
    });
    expect(
      screen.getAllByText("Rounds Judged: 3/3 toward +1 Free Fight Credit")
        .length
    ).toBeGreaterThan(0);
    expect(screen.getByText("Velvet Fox Takes the Crown!")).toBeInTheDocument();
  });
});
