import { describe, expect, it } from "vitest";

import {
  computeRoundOverruleStats,
  getPublicReplayByShareSlug,
  MatchConflictError,
  MatchNotFoundError,
  MatchValidationError,
  resolveRequestVoterIdentity,
  resolveVoterKeyFromCookieValue,
  submitJudgeOverrule,
  VOTER_COOKIE_NAME,
  type OverruleDbClient,
  type PublicReplayDbClient,
} from "../index";

type StoredOverrule = {
  roundId: string;
  voterKey: string;
  userId: string | null;
  pickedContestantId: string;
  agreedWithJudge: boolean;
};

function createFakeOverruleDb(
  status: "completed" | "in_progress" = "completed"
) {
  const votes = new Map<string, StoredOverrule>();

  const matchRecord = {
    id: "match-1",
    shareSlug: "abc1234567",
    creatorId: "user-creator",
    mode: "autonomous",
    arenaId: "comedy",
    formatId: "roast-me",
    stageTheme: "neon",
    judgePersonaId: "ruthless-heckler",
    judgeProvider: "claude",
    judgeModelId: "anthropic/claude-3.5-haiku",
    topic: "Roast my 47 browser tabs",
    status,
    totalRounds: 2,
    winnerContestantId: "c1",
    createdAt: new Date("2026-12-15T10:00:00.000Z"),
    updatedAt: new Date("2026-12-15T10:10:00.000Z"),
    contestants: [
      {
        id: "c1",
        matchId: "match-1",
        slotIndex: 0,
        mascotId: "velvet-fox",
        displayName: "Velvet Fox",
        provider: "openai",
        modelId: "openai/gpt-4o-mini",
        totalScore: 18.5,
      },
      {
        id: "c2",
        matchId: "match-1",
        slotIndex: 1,
        mascotId: "toaster-knight",
        displayName: "Toaster Knight",
        provider: "gemini",
        modelId: "google/gemini-2.5-flash",
        totalScore: 15.0,
      },
      {
        id: "c3",
        matchId: "match-1",
        slotIndex: 2,
        mascotId: "neon-pigeon",
        displayName: "Neon Pigeon",
        provider: "grok",
        modelId: "x-ai/grok-3-mini",
        totalScore: 14.0,
      },
    ],
    rounds: [
      {
        id: "r1",
        matchId: "match-1",
        roundNumber: 1,
        prompt: "Roast my 47 browser tabs",
        status: "judged",
        judgeDecision: "c1",
        judgeSummary: "Velvet Fox had the sharpest punchline.",
        nextPromptSuggestion: null,
        createdAt: new Date("2026-12-15T10:02:00.000Z"),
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
            createdAt: new Date("2026-12-15T10:02:10.000Z"),
          },
          {
            id: "resp-2",
            roundId: "r1",
            contestantId: "c2",
            content: "Chrome just asked for hazard pay.",
            wordCount: 6,
            isRefusalFallback: false,
            aiScore: 8.0,
            aiNotes: "Solid opener.",
            isRoundWinner: false,
            createdAt: new Date("2026-12-15T10:02:10.000Z"),
          },
        ],
        humanJudgments: [],
      },
    ],
  };

  const db = {
    match: {
      findUnique: async ({
        where,
      }: {
        where: { id?: string; shareSlug?: string };
      }) => {
        const matchesById = where.id === matchRecord.id;
        const matchesBySlug = where.shareSlug === matchRecord.shareSlug;
        if (!matchesById && !matchesBySlug) return null;
        return {
          ...matchRecord,
          rounds: matchRecord.rounds.map((round) => ({
            ...round,
            judgeOverrules: [...votes.values()].filter(
              (vote) => vote.roundId === round.id
            ),
          })),
        };
      },
    },
    judgeOverrule: {
      upsert: async ({
        where,
        create,
        update,
      }: {
        where: { roundId_voterKey: { roundId: string; voterKey: string } };
        create: StoredOverrule;
        update: Partial<StoredOverrule>;
      }) => {
        const key = `${where.roundId_voterKey.roundId}:${where.roundId_voterKey.voterKey}`;
        const existing = votes.get(key);
        const next: StoredOverrule = existing
          ? { ...existing, ...update }
          : create;
        votes.set(key, next);
        return next;
      },
      findMany: async ({ where }: { where: { roundId: string } }) =>
        [...votes.values()].filter((vote) => vote.roundId === where.roundId),
    },
  };

  return {
    db: db as unknown as OverruleDbClient & PublicReplayDbClient,
    votes,
  };
}

describe("voter-cookie helpers", () => {
  const testEnv: NodeJS.ProcessEnv = {
    NODE_ENV: "test",
    BETTER_AUTH_SECRET: "test-secret-1234567890",
  };

  it("should issue a signed cookie for anonymous requests and verify it on repeat visits", () => {
    const firstReq = new Request(
      "http://localhost:3000/api/matches/m1/overrule"
    );
    const first = resolveRequestVoterIdentity(firstReq, null, testEnv);

    expect(first.voterKey).toMatch(/^anon:[a-f0-9]{32}$/);
    expect(first.cookieValueToSet).toBeTruthy();

    const secondReq = new Request(
      "http://localhost:3000/api/matches/m1/overrule",
      {
        headers: {
          cookie: `${VOTER_COOKIE_NAME}=${encodeURIComponent(first.cookieValueToSet ?? "")}`,
        },
      }
    );
    const second = resolveRequestVoterIdentity(secondReq, null, testEnv);

    expect(second.voterKey).toBe(first.voterKey);
    expect(second.cookieValueToSet).toBeNull();
    expect(
      resolveVoterKeyFromCookieValue(first.cookieValueToSet, testEnv)
    ).toBe(first.voterKey);
  });

  it("should safely recover from malformed percent-encoded cookies without throwing", () => {
    const malformedReq = new Request(
      "http://localhost:3000/api/matches/m1/overrule",
      {
        headers: {
          cookie: `${VOTER_COOKIE_NAME}=%E0%A4%A`,
        },
      }
    );

    const resolved = resolveRequestVoterIdentity(malformedReq, null, testEnv);
    expect(resolved.voterKey).toMatch(/^anon:[a-f0-9]{32}$/);
    expect(resolved.cookieValueToSet).toBeTruthy();
    expect(resolveVoterKeyFromCookieValue("%E0%A4%A", testEnv)).toBeNull();
  });

  it("should prefer authenticated user identity over cookies", () => {
    const req = new Request("http://localhost:3000/api/matches/m1/overrule");
    const resolved = resolveRequestVoterIdentity(req, "user-42", testEnv);
    expect(resolved).toEqual({
      voterKey: "user:user-42",
      cookieValueToSet: null,
    });
  });
});

describe("submitJudgeOverrule and getPublicReplayByShareSlug", () => {
  it("should record 1-tap overrule votes, dedupe by voterKey, and compute Judge vs. Crowd stats", async () => {
    const { db } = createFakeOverruleDb("completed");

    const first = await submitJudgeOverrule(
      {
        matchId: "match-1",
        roundId: "r1",
        pickedContestantId: "c1",
        voterKey: "anon:voter-a",
      },
      db
    );
    expect(first.agreedWithJudge).toBe(true);
    expect(first.totalVotes).toBe(1);
    expect(first.agreementPercent).toBe(100);
    expect(first.votesByContestantId).toEqual({ c1: 1 });
    expect(first.viewerPickContestantId).toBe("c1");

    const second = await submitJudgeOverrule(
      {
        matchId: "match-1",
        roundId: "r1",
        pickedContestantId: "c2",
        voterKey: "anon:voter-b",
      },
      db
    );
    expect(second.agreedWithJudge).toBe(false);
    expect(second.totalVotes).toBe(2);
    expect(second.agreedVotes).toBe(1);
    expect(second.agreementPercent).toBe(50);
    expect(second.votesByContestantId).toEqual({ c1: 1, c2: 1 });

    // Same voter switching their vote updates in-place instead of double-counting.
    const switched = await submitJudgeOverrule(
      {
        matchId: "match-1",
        roundId: "r1",
        pickedContestantId: "c2",
        voterKey: "anon:voter-a",
      },
      db
    );
    expect(switched.totalVotes).toBe(2);
    expect(switched.agreedVotes).toBe(0);
    expect(switched.agreementPercent).toBe(0);
    expect(switched.votesByContestantId).toEqual({ c2: 2 });
  });

  it("should reject missing matches, incomplete matches, and invalid round/contestant ids", async () => {
    const { db } = createFakeOverruleDb("completed");
    const { db: inProgressDb } = createFakeOverruleDb("in_progress");

    await expect(
      submitJudgeOverrule(
        {
          matchId: "missing",
          roundId: "r1",
          pickedContestantId: "c1",
          voterKey: "anon:v1",
        },
        db
      )
    ).rejects.toBeInstanceOf(MatchNotFoundError);

    await expect(
      submitJudgeOverrule(
        {
          matchId: "match-1",
          roundId: "r1",
          pickedContestantId: "c1",
          voterKey: "anon:v1",
        },
        inProgressDb
      )
    ).rejects.toBeInstanceOf(MatchConflictError);

    await expect(
      submitJudgeOverrule(
        {
          matchId: "match-1",
          roundId: "wrong-round",
          pickedContestantId: "c1",
          voterKey: "anon:v1",
        },
        db
      )
    ).rejects.toBeInstanceOf(MatchValidationError);

    await expect(
      submitJudgeOverrule(
        {
          matchId: "match-1",
          roundId: "r1",
          pickedContestantId: "wrong-contestant",
          voterKey: "anon:v1",
        },
        db
      )
    ).rejects.toBeInstanceOf(MatchValidationError);
  });

  it("should load public replay with redacted providers and per-round overrule stats", async () => {
    const { db } = createFakeOverruleDb("completed");
    await submitJudgeOverrule(
      {
        matchId: "match-1",
        roundId: "r1",
        pickedContestantId: "c1",
        voterKey: "anon:viewer-1",
      },
      db
    );

    const replay = await getPublicReplayByShareSlug(
      "abc1234567",
      "anon:viewer-1",
      db
    );
    expect(replay).not.toBeNull();
    expect(replay?.match.providersRevealed).toBe(false);
    expect(replay?.match.judgeProvider).toBeNull();
    expect(replay?.match.contestants.every((c) => c.provider === null)).toBe(
      true
    );
    expect(replay?.overruleStatsByRoundId.r1).toEqual({
      roundId: "r1",
      totalVotes: 1,
      agreedVotes: 1,
      agreementPercent: 100,
      votesByContestantId: { c1: 1 },
      viewerPickContestantId: "c1",
    });

    const { db: inProgressDb } = createFakeOverruleDb("in_progress");
    expect(
      await getPublicReplayByShareSlug("abc1234567", null, inProgressDb)
    ).toBeNull();
    expect(await getPublicReplayByShareSlug("unknown", null, db)).toBeNull();
  });

  it("should compute null agreementPercent when a round has zero votes", () => {
    expect(computeRoundOverruleStats("r-empty", [])).toEqual({
      roundId: "r-empty",
      totalVotes: 0,
      agreedVotes: 0,
      agreementPercent: null,
      votesByContestantId: {},
      viewerPickContestantId: null,
    });
  });
});
