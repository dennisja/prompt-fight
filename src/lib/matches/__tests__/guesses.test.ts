import { describe, expect, it } from "vitest";

import {
  MatchConflictError,
  MatchNotFoundError,
  MatchValidationError,
  SubmitModelGuessSchema,
  submitModelGuesses,
  type MatchWithDetails,
  type ModelGuessDbClient,
} from "@/lib/matches";

type StoredGuess = {
  id: string;
  matchId: string;
  guesserKey: string;
  userId: string | null;
  guessesJson: unknown;
  correctCount: number;
  totalCount: number;
  createdAt: Date;
};

function buildMatchRecord(
  overrides: Partial<MatchWithDetails> = {}
): MatchWithDetails {
  const now = new Date("2026-12-15T10:00:00.000Z");
  return {
    id: "match-1",
    shareSlug: "abc123slug",
    creatorId: "user-1",
    mode: "autonomous",
    arenaId: "comedy",
    formatId: "roast-me",
    stageTheme: "arena",
    judgePersonaId: "ruthless-heckler",
    judgeProvider: "claude",
    judgeModelId: "anthropic/claude-3.5-haiku",
    topic: "Roast my 47 browser tabs",
    status: "completed",
    totalRounds: 3,
    winnerContestantId: "c1",
    createdAt: now,
    updatedAt: now,
    contestants: [
      {
        id: "c1",
        matchId: "match-1",
        slotIndex: 0,
        mascotId: "velvet-fox",
        displayName: "Velvet Fox",
        provider: "openai",
        modelId: "openai/gpt-4o-mini",
        totalScore: 28.5,
      },
      {
        id: "c2",
        matchId: "match-1",
        slotIndex: 1,
        mascotId: "toaster-knight",
        displayName: "Toaster Knight",
        provider: "gemini",
        modelId: "google/gemini-2.5-flash",
        totalScore: 25.0,
      },
      {
        id: "c3",
        matchId: "match-1",
        slotIndex: 2,
        mascotId: "neon-pigeon",
        displayName: "Neon Pigeon",
        provider: "grok",
        modelId: "x-ai/grok-3-mini",
        totalScore: 22.0,
      },
    ],
    rounds: [],
    ...overrides,
  };
}

function createFakeGuessDb(initialMatches: MatchWithDetails[]) {
  const matches = new Map(initialMatches.map((m) => [m.id, m]));
  const guesses = new Map<string, StoredGuess>();
  const users = new Map<string, { id: string; creditBalance: number }>([
    ["user-1", { id: "user-1", creditBalance: 3 }],
  ]);
  const ledger = new Map<
    string,
    { userId: string; delta: number; reason: string; idempotencyKey: string }
  >();
  let seq = 1;

  const guessKey = (matchId: string, guesserKey: string) =>
    `${matchId}::${guesserKey}`;

  const tx = {
    match: {
      findUnique: async ({ where }: { where: { id: string } }) =>
        matches.get(where.id) ?? null,
    },
    modelGuess: {
      findUnique: async ({
        where,
      }: {
        where: { matchId_guesserKey: { matchId: string; guesserKey: string } };
      }) =>
        guesses.get(
          guessKey(
            where.matchId_guesserKey.matchId,
            where.matchId_guesserKey.guesserKey
          )
        ) ?? null,
      create: async ({
        data,
      }: {
        data: Omit<StoredGuess, "id" | "createdAt">;
      }) => {
        const key = guessKey(data.matchId, data.guesserKey);
        if (guesses.has(key)) {
          throw Object.assign(new Error("Unique constraint failed"), {
            code: "P2002",
          });
        }
        const record: StoredGuess = {
          ...data,
          id: `guess_${seq++}`,
          createdAt: new Date(),
        };
        guesses.set(key, record);
        return record;
      },
    },
    user: {
      findUnique: async ({ where }: { where: { id: string } }) =>
        users.get(where.id) ?? null,
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: { creditBalance?: { increment?: number } };
      }) => {
        const user = users.get(where.id);
        if (!user) throw new Error("User not found");
        user.creditBalance += data.creditBalance?.increment ?? 0;
        return user;
      },
    },
    creditLedgerEntry: {
      findUnique: async ({ where }: { where: { idempotencyKey: string } }) =>
        ledger.get(where.idempotencyKey) ?? null,
      create: async ({
        data,
      }: {
        data: {
          userId: string;
          delta: number;
          reason: string;
          idempotencyKey: string;
        };
      }) => {
        if (ledger.has(data.idempotencyKey)) {
          throw Object.assign(new Error("Unique constraint failed"), {
            code: "P2002",
          });
        }
        ledger.set(data.idempotencyKey, data);
        return data;
      },
    },
  };

  const db = {
    ...tx,
    $transaction: async <T>(fn: (client: typeof tx) => Promise<T>) => fn(tx),
  } as unknown as ModelGuessDbClient;

  return { db, guesses, users, ledger };
}

describe("SubmitModelGuessSchema", () => {
  it("should accept unique providers and skip payloads while rejecting duplicates or empty guesses", () => {
    expect(
      SubmitModelGuessSchema.safeParse({
        guesses: { c1: "openai", c2: "gemini", c3: "grok" },
      }).success
    ).toBe(true);

    expect(SubmitModelGuessSchema.safeParse({ isSkipped: true }).success).toBe(
      true
    );

    expect(
      SubmitModelGuessSchema.safeParse({
        guesses: { c1: "openai", c2: "openai", c3: "grok" },
      }).success
    ).toBe(false);

    expect(SubmitModelGuessSchema.safeParse({ guesses: {} }).success).toBe(
      false
    );
  });
});

describe("submitModelGuesses", () => {
  it("should reject missing matches with 404 error and unfinished matches with 409 conflict error", async () => {
    const { db } = createFakeGuessDb([
      buildMatchRecord({ id: "in-progress-match", status: "in_progress" }),
    ]);

    await expect(
      submitModelGuesses(
        {
          matchId: "missing-id",
          userId: "user-1",
          guesserKey: "user:user-1",
          input: { isSkipped: true },
        },
        db
      )
    ).rejects.toBeInstanceOf(MatchNotFoundError);

    await expect(
      submitModelGuesses(
        {
          matchId: "in-progress-match",
          userId: "user-1",
          guesserKey: "user:user-1",
          input: { guesses: { c1: "openai", c2: "gemini", c3: "grok" } },
        },
        db
      )
    ).rejects.toBeInstanceOf(MatchConflictError);
  });

  it("should reject incomplete or mismatched contestant mappings", async () => {
    const { db } = createFakeGuessDb([buildMatchRecord()]);

    await expect(
      submitModelGuesses(
        {
          matchId: "match-1",
          userId: "user-1",
          guesserKey: "user:user-1",
          input: { guesses: { c1: "openai", c2: "gemini" } },
        },
        db
      )
    ).rejects.toBeInstanceOf(MatchValidationError);
  });

  it("should award +1 Model Detective bonus on first 3/3 sweep and stay idempotent on retries and later matches", async () => {
    const match2 = buildMatchRecord({
      id: "match-2",
      shareSlug: "second-slug",
      contestants: buildMatchRecord().contestants.map((c) => ({
        ...c,
        matchId: "match-2",
      })),
    });
    const { db, guesses, users } = createFakeGuessDb([
      buildMatchRecord(),
      match2,
    ]);

    const first = await submitModelGuesses(
      {
        matchId: "match-1",
        userId: "user-1",
        guesserKey: "user:user-1",
        input: { guesses: { c1: "openai", c2: "gemini", c3: "grok" } },
      },
      db
    );

    expect(first.correctCount).toBe(3);
    expect(first.totalCount).toBe(3);
    expect(first.alreadyGuessed).toBe(false);
    expect(first.detectiveBonus).toEqual({ awarded: true, balance: 4 });
    expect(first.judge).toEqual({
      judgeProvider: "claude",
      judgeModelId: "anthropic/claude-3.5-haiku",
    });
    expect(first.match.providersRevealed).toBe(true);
    expect(first.match.contestants[0]?.provider).toBe("openai");
    expect(users.get("user-1")?.creditBalance).toBe(4);
    expect(guesses.size).toBe(1);

    // Repeat submission for same match is idempotent and does not double-grant.
    const retry = await submitModelGuesses(
      {
        matchId: "match-1",
        userId: "user-1",
        guesserKey: "user:user-1",
        input: { guesses: { c1: "grok", c2: "openai", c3: "gemini" } },
      },
      db
    );
    expect(retry.alreadyGuessed).toBe(true);
    expect(retry.correctCount).toBe(3);
    expect(retry.detectiveBonus).toEqual({ awarded: false });
    expect(users.get("user-1")?.creditBalance).toBe(4);

    // A second 3/3 sweep on another match records the guess but does not re-award the one-time bonus.
    const secondSweep = await submitModelGuesses(
      {
        matchId: "match-2",
        userId: "user-1",
        guesserKey: "user:user-1",
        input: { guesses: { c1: "openai", c2: "gemini", c3: "grok" } },
      },
      db
    );
    expect(secondSweep.correctCount).toBe(3);
    expect(secondSweep.detectiveBonus).toEqual({ awarded: false, balance: 4 });
    expect(users.get("user-1")?.creditBalance).toBe(4);
  });

  it("should allow skip-to-reveal without recording a guess or granting a bonus", async () => {
    const { db, guesses, users } = createFakeGuessDb([buildMatchRecord()]);

    const skipped = await submitModelGuesses(
      {
        matchId: "match-1",
        userId: "user-1",
        guesserKey: "user:user-1",
        input: { isSkipped: true },
      },
      db
    );

    expect(skipped.isSkipped).toBe(true);
    expect(skipped.correctCount).toBe(0);
    expect(skipped.detectiveBonus).toEqual({ awarded: false });
    expect(skipped.match.providersRevealed).toBe(true);
    expect(skipped.breakdown.every((b) => b.guessedProvider === null)).toBe(
      true
    );
    expect(guesses.size).toBe(0);
    expect(users.get("user-1")?.creditBalance).toBe(3);
  });

  it("should allow anonymous replay viewers to record guesses without granting user credits", async () => {
    const { db, guesses } = createFakeGuessDb([buildMatchRecord()]);

    const anonResult = await submitModelGuesses(
      {
        matchId: "match-1",
        userId: null,
        guesserKey: "anon:abcdef123456",
        input: { guesses: { c1: "openai", c2: "grok", c3: "gemini" } },
      },
      db
    );

    expect(anonResult.correctCount).toBe(1);
    expect(anonResult.totalCount).toBe(3);
    expect(anonResult.detectiveBonus).toEqual({ awarded: false });
    expect(guesses.size).toBe(1);
  });
});
