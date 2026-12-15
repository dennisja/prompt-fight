import { afterEach, describe, expect, it, vi } from "vitest";

import type { PublicReplayMatch } from "@/lib/matches";

vi.mock("@/lib/matches", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/matches")>();
  return {
    ...actual,
    getPublicReplayByShareSlug: vi.fn(),
  };
});

import { getPublicReplayByShareSlug } from "@/lib/matches";

import OpenGraphImage, { contentType, size } from "../opengraph-image";

const mockedGetPublicReplay = vi.mocked(getPublicReplayByShareSlug);

function buildReplayFixture(
  stageTheme: "arena" | "neon" | "paper"
): PublicReplayMatch {
  return {
    match: {
      id: "match-og-1",
      shareSlug: "og-slug-1",
      mode: "autonomous",
      arenaId: "comedy",
      formatId: "roast-me",
      stageTheme,
      judgePersonaId: "ruthless-heckler",
      judgeProvider: null,
      judgeModelId: null,
      providersRevealed: false,
      topic: "Roast my 47 browser tabs",
      status: "completed",
      totalRounds: 1,
      winnerContestantId: "c1",
      createdAt: "2026-12-15T10:00:00.000Z",
      updatedAt: "2026-12-15T10:05:00.000Z",
      contestants: [
        {
          id: "c1",
          slotIndex: 0,
          mascotId: "velvet-fox",
          displayName: "Velvet Fox",
          provider: null,
          modelId: null,
          totalScore: 9.5,
        },
        {
          id: "c2",
          slotIndex: 1,
          mascotId: "toaster-knight",
          displayName: "Toaster Knight",
          provider: null,
          modelId: null,
          totalScore: 8.0,
        },
        {
          id: "c3",
          slotIndex: 2,
          mascotId: "neon-pigeon",
          displayName: "Neon Pigeon",
          provider: null,
          modelId: null,
          totalScore: 7.5,
        },
      ],
      rounds: [
        {
          id: "r1",
          roundNumber: 1,
          prompt: "Roast my 47 browser tabs",
          status: "judged",
          judgeDecision: "c1",
          judgeSummary: "Velvet Fox won cleanly.",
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
              aiNotes: "Crisp closer.",
              isRoundWinner: true,
              createdAt: "2026-12-15T10:01:05.000Z",
            },
          ],
          humanJudgments: [],
        },
      ],
    },
    overruleStatsByRoundId: {},
  };
}

describe("Replay OpenGraph image route", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should export standard OG dimensions and image/png contentType", () => {
    expect(size).toEqual({ width: 1200, height: 630 });
    expect(contentType).toBe("image/png");
  });

  it("should return 200 image/png for a completed replay match", async () => {
    mockedGetPublicReplay.mockResolvedValueOnce(buildReplayFixture("arena"));

    const response = await OpenGraphImage({
      params: Promise.resolve({ shareSlug: "og-slug-1" }),
    });

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("image/png");
  });

  it("should gracefully return 200 image/png fallback card when match is missing", async () => {
    mockedGetPublicReplay.mockResolvedValueOnce(null);

    const response = await OpenGraphImage({
      params: Promise.resolve({ shareSlug: "missing-slug" }),
    });

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("image/png");
  });
});
