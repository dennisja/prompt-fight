import { beforeEach, describe, expect, it, vi } from "vitest";

import { UnauthorizedError } from "@/lib/auth/session";
import { InsufficientCreditsError } from "@/lib/credits";
import {
  MatchConflictError,
  MatchNotFoundError,
  type SerializedMatch,
  type SerializedMatchRound,
} from "@/lib/matches";

const {
  mockRequireUser,
  mockCreateMatch,
  mockExecuteNextRound,
  mockSubmitHumanJudgment,
} = vi.hoisted(() => ({
  mockRequireUser: vi.fn(),
  mockCreateMatch: vi.fn(),
  mockExecuteNextRound: vi.fn(),
  mockSubmitHumanJudgment: vi.fn(),
}));

vi.mock("@/lib/auth/session", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/auth/session")>();
  return {
    ...original,
    requireUser: mockRequireUser,
  };
});

vi.mock("@/lib/matches", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/matches")>();
  return {
    ...original,
    createMatch: mockCreateMatch,
    executeNextRound: mockExecuteNextRound,
    submitHumanJudgment: mockSubmitHumanJudgment,
  };
});

import { POST as postJudge } from "@/app/api/matches/[id]/judge/route";
import { POST as postRounds } from "@/app/api/matches/[id]/rounds/route";
import { POST as postMatches } from "@/app/api/matches/route";

function makeRedactedMatch(
  overrides: Partial<SerializedMatch> = {}
): SerializedMatch {
  return {
    id: "match_1",
    shareSlug: "abc123xyz0",
    mode: "autonomous",
    arenaId: "comedy",
    formatId: "roast-me",
    stageTheme: "neon",
    judgePersonaId: "ruthless-heckler",
    judgeProvider: null,
    judgeModelId: null,
    providersRevealed: false,
    topic: "I am a developer who debugs CSS with random z-index numbers.",
    status: "in_progress",
    totalRounds: 3,
    winnerContestantId: null,
    createdAt: "2026-12-15T00:00:00.000Z",
    updatedAt: "2026-12-15T00:00:00.000Z",
    contestants: [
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
    ],
    rounds: [],
    ...overrides,
  };
}

function makeJsonRequest(
  url: string,
  body?: unknown,
  headers: Record<string, string> = {}
): Request {
  return new Request(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "http://localhost:3000",
      host: "localhost:3000",
      ...headers,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

describe("match API route handlers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireUser.mockResolvedValue({
      id: "user-1",
      name: "Stage Host",
      email: "host@promptfight.dev",
      image: null,
      creditBalance: 3,
      mode2JudgedRoundsCount: 0,
    });
  });

  describe("POST /api/matches", () => {
    it("should reject cross-origin requests with 403 before calling auth or services", async () => {
      const request = makeJsonRequest(
        "http://localhost:3000/api/matches",
        {
          mode: "human_judge",
          arenaId: "comedy",
          formatId: "roast-me",
          topic: "I am a programmer who forgets semicolons.",
        },
        { origin: "https://evil.example" }
      );

      const response = await postMatches(request);
      const json = await response.json();

      expect(response.status).toBe(403);
      expect(json.code).toBe("FORBIDDEN_ORIGIN");
      expect(mockRequireUser).not.toHaveBeenCalled();
    });

    it("should return 401 when unauthenticated", async () => {
      mockRequireUser.mockRejectedValueOnce(new UnauthorizedError());

      const response = await postMatches(
        makeJsonRequest("http://localhost:3000/api/matches", {})
      );

      expect(response.status).toBe(401);
      expect((await response.json()).code).toBe("UNAUTHORIZED");
    });

    it("should return 400 with Zod issues when topic fails safety rules", async () => {
      const response = await postMatches(
        makeJsonRequest("http://localhost:3000/api/matches", {
          mode: "autonomous",
          arenaId: "comedy",
          formatId: "roast-me",
          topic: "Roast my coworker @brad who steals lunch.",
        })
      );
      const json = await response.json();

      expect(response.status).toBe(400);
      expect(json.code).toBe("MATCH_VALIDATION_ERROR");
      expect(Array.isArray(json.issues)).toBe(true);
      expect(json.issues.length).toBeGreaterThan(0);
      expect(mockCreateMatch).not.toHaveBeenCalled();
    });

    it("should return 402 INSUFFICIENT_CREDITS when Mode 1 balance is 0", async () => {
      mockCreateMatch.mockRejectedValueOnce(
        new InsufficientCreditsError("user-1", 0, 1)
      );

      const response = await postMatches(
        makeJsonRequest("http://localhost:3000/api/matches", {
          mode: "autonomous",
          arenaId: "comedy",
          formatId: "roast-me",
          topic: "I am a night owl who drinks espresso at midnight.",
        })
      );
      const json = await response.json();

      expect(response.status).toBe(402);
      expect(json.code).toBe("INSUFFICIENT_CREDITS");
      expect(json.balance).toBe(0);
      expect(json.required).toBe(1);
    });

    it("should return 201 with redacted match payload on valid creation", async () => {
      const redacted = makeRedactedMatch();
      mockCreateMatch.mockResolvedValueOnce({
        match: redacted,
        creditsSpent: 1,
        creditBalance: 2,
      });

      const response = await postMatches(
        makeJsonRequest("http://localhost:3000/api/matches", {
          mode: "autonomous",
          arenaId: "comedy",
          formatId: "roast-me",
          topic: "I am a developer who debugs CSS with random z-index numbers.",
        })
      );
      const json = await response.json();

      expect(response.status).toBe(201);
      expect(json.creditsSpent).toBe(1);
      expect(json.creditBalance).toBe(2);
      expect(json.match.judgeProvider).toBeNull();
      expect(json.match.providersRevealed).toBe(false);
    });
  });

  describe("POST /api/matches/[id]/rounds", () => {
    it("should execute the next round and return 200 with redacted match", async () => {
      const round: SerializedMatchRound = {
        id: "round_1",
        roundNumber: 1,
        prompt: "I am a developer who debugs CSS with random z-index numbers.",
        status: "completed",
        judgeDecision: "continue_topic",
        judgeSummary: "Sharp punchlines all around.",
        nextPromptSuggestion: null,
        createdAt: "2026-12-15T00:00:01.000Z",
        responses: [],
        humanJudgments: [],
      };
      mockExecuteNextRound.mockResolvedValueOnce({
        match: makeRedactedMatch({ rounds: [round] }),
        round,
      });

      const response = await postRounds(
        makeJsonRequest("http://localhost:3000/api/matches/match_1/rounds"),
        { params: Promise.resolve({ id: "match_1" }) }
      );
      const json = await response.json();

      expect(response.status).toBe(200);
      expect(mockExecuteNextRound).toHaveBeenCalledWith("user-1", "match_1");
      expect(json.round.roundNumber).toBe(1);
      expect(json.match.judgeProvider).toBeNull();
    });

    it("should map MatchNotFoundError to 404 and MatchConflictError to 409", async () => {
      mockExecuteNextRound.mockRejectedValueOnce(new MatchNotFoundError());
      const notFoundRes = await postRounds(
        makeJsonRequest("http://localhost:3000/api/matches/missing/rounds"),
        { params: Promise.resolve({ id: "missing" }) }
      );
      expect(notFoundRes.status).toBe(404);

      mockExecuteNextRound.mockRejectedValueOnce(
        new MatchConflictError("Awaiting human judgment.")
      );
      const conflictRes = await postRounds(
        makeJsonRequest("http://localhost:3000/api/matches/match_1/rounds"),
        { params: Promise.resolve({ id: "match_1" }) }
      );
      expect(conflictRes.status).toBe(409);
    });
  });

  describe("POST /api/matches/[id]/judge", () => {
    it("should reject invalid whyTags with 400 and Zod issues", async () => {
      const response = await postJudge(
        makeJsonRequest("http://localhost:3000/api/matches/match_1/judge", {
          winnerContestantId: "c1",
          whyTags: [],
        }),
        { params: Promise.resolve({ id: "match_1" }) }
      );
      const json = await response.json();

      expect(response.status).toBe(400);
      expect(json.code).toBe("MATCH_VALIDATION_ERROR");
      expect(Array.isArray(json.issues)).toBe(true);
      expect(mockSubmitHumanJudgment).not.toHaveBeenCalled();
    });

    it("should persist Mode 2 judgment and return earnBack progress with 200", async () => {
      mockSubmitHumanJudgment.mockResolvedValueOnce({
        match: makeRedactedMatch({ mode: "human_judge" }),
        earnBack: {
          isApplied: true,
          balance: 1,
          judgedRoundsCount: 3,
          hasEarnedCredit: true,
          progress: 0,
        },
      });

      const response = await postJudge(
        makeJsonRequest("http://localhost:3000/api/matches/match_1/judge", {
          winnerContestantId: "c1",
          whyTags: ["clever", "savage"],
          comment: "Instant mic drop.",
        }),
        { params: Promise.resolve({ id: "match_1" }) }
      );
      const json = await response.json();

      expect(response.status).toBe(200);
      expect(json.earnBack.hasEarnedCredit).toBe(true);
      expect(json.earnBack.balance).toBe(1);
      expect(json.match.providersRevealed).toBe(false);
    });

    it("should sanitize unexpected internal errors into 500 without leaking stack traces", async () => {
      const consoleErrorSpy = vi
        .spyOn(console, "error")
        .mockImplementation(() => undefined);
      mockSubmitHumanJudgment.mockRejectedValueOnce(
        new Error("SENSITIVE_DB_CONNECTION_STRING")
      );

      const response = await postJudge(
        makeJsonRequest("http://localhost:3000/api/matches/match_1/judge", {
          winnerContestantId: "c1",
          whyTags: ["clever"],
        }),
        { params: Promise.resolve({ id: "match_1" }) }
      );
      const text = await response.text();

      expect(response.status).toBe(500);
      expect(text).not.toContain("SENSITIVE_DB_CONNECTION_STRING");
      expect(JSON.parse(text).code).toBe("INTERNAL_ERROR");
      consoleErrorSpy.mockRestore();
    });
  });
});
