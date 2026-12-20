import type { MatchDbClient, MatchWithDetails } from "@/lib/matches";

type FakeUser = {
  id: string;
  creditBalance: number;
  mode2JudgedRoundsCount: number;
};

type FakeLedgerEntry = {
  userId: string;
  delta: number;
  balanceAfter: number;
  reason: string;
  referenceId: string | null;
  idempotencyKey: string;
};

type FakeContestant = MatchWithDetails["contestants"][number];
type FakeRound = MatchWithDetails["rounds"][number];
type FakeResponse = FakeRound["responses"][number];
type FakeJudgment = FakeRound["humanJudgments"][number];

type FakeState = {
  seq: number;
  users: Map<string, FakeUser>;
  ledger: FakeLedgerEntry[];
  matches: Map<string, MatchWithDetails>;
};

type NumberUpdate = { increment?: number; decrement?: number };

function applyNumberUpdate(current: number, update?: NumberUpdate): number {
  return current + (update?.increment ?? 0) - (update?.decrement ?? 0);
}

function cloneMatch(match: MatchWithDetails): MatchWithDetails {
  return {
    ...match,
    createdAt: new Date(match.createdAt),
    updatedAt: new Date(match.updatedAt),
    contestants: match.contestants.map((c) => ({ ...c })),
    rounds: match.rounds.map((r) => ({
      ...r,
      createdAt: new Date(r.createdAt),
      responses: r.responses.map((res) => ({
        ...res,
        createdAt: new Date(res.createdAt),
      })),
      humanJudgments: r.humanJudgments.map((j) => ({
        ...j,
        whyTags: [...j.whyTags],
        createdAt: new Date(j.createdAt),
      })),
    })),
  };
}

function cloneState(state: FakeState): FakeState {
  return {
    seq: state.seq,
    users: new Map([...state.users].map(([id, user]) => [id, { ...user }])),
    ledger: state.ledger.map((entry) => ({ ...entry })),
    matches: new Map(
      [...state.matches].map(([id, match]) => [id, cloneMatch(match)])
    ),
  };
}

/**
 * In-memory Prisma double for match + credit ledger transactions.
 * Rolls back all mutations atomically if any operation inside `$transaction` throws.
 */
export function createFakeMatchDb(
  users: Array<Pick<FakeUser, "id"> & Partial<FakeUser>>
) {
  let state: FakeState = {
    seq: 1,
    users: new Map(
      users.map((user) => [
        user.id,
        { creditBalance: 0, mode2JudgedRoundsCount: 0, ...user },
      ])
    ),
    ledger: [],
    matches: new Map(),
  };

  const nextId = (prefix: string) => `${prefix}_${state.seq++}`;

  const requireUser = (id: string): FakeUser => {
    const user = state.users.get(id);
    if (!user) {
      throw Object.assign(new Error(`User ${id} not found`), { code: "P2025" });
    }
    return user;
  };

  const findRoundById = (roundId: string): FakeRound | undefined => {
    for (const match of state.matches.values()) {
      const round = match.rounds.find((item) => item.id === roundId);
      if (round) return round;
    }
    return undefined;
  };

  const findContestantById = (
    contestantId: string
  ): FakeContestant | undefined => {
    for (const match of state.matches.values()) {
      const contestant = match.contestants.find(
        (item) => item.id === contestantId
      );
      if (contestant) return contestant;
    }
    return undefined;
  };

  const tx = {
    user: {
      findUnique: async ({ where }: { where: { id: string } }) => {
        const user = state.users.get(where.id);
        return user ? { ...user } : null;
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: {
          creditBalance?: NumberUpdate;
          mode2JudgedRoundsCount?: NumberUpdate;
        };
      }) => {
        const user = requireUser(where.id);
        user.creditBalance = applyNumberUpdate(
          user.creditBalance,
          data.creditBalance
        );
        user.mode2JudgedRoundsCount = applyNumberUpdate(
          user.mode2JudgedRoundsCount,
          data.mode2JudgedRoundsCount
        );
        return { ...user };
      },
      updateMany: async ({
        where,
        data,
      }: {
        where: { id: string; creditBalance: { gte: number } };
        data: { creditBalance?: NumberUpdate };
      }) => {
        const user = state.users.get(where.id);
        if (!user || user.creditBalance < where.creditBalance.gte) {
          return { count: 0 };
        }
        user.creditBalance = applyNumberUpdate(
          user.creditBalance,
          data.creditBalance
        );
        return { count: 1 };
      },
    },
    creditLedgerEntry: {
      findUnique: async ({ where }: { where: { idempotencyKey: string } }) => {
        const entry = state.ledger.find(
          (row) => row.idempotencyKey === where.idempotencyKey
        );
        return entry ? { id: entry.idempotencyKey } : null;
      },
      create: async ({ data }: { data: FakeLedgerEntry }) => {
        if (
          state.ledger.some((row) => row.idempotencyKey === data.idempotencyKey)
        ) {
          throw Object.assign(new Error("Unique violation"), { code: "P2002" });
        }
        state.ledger.push({ ...data });
        return { ...data };
      },
    },
    match: {
      findUnique: async ({ where }: { where: { id: string } }) => {
        const match = state.matches.get(where.id);
        return match ? cloneMatch(match) : null;
      },
      findUniqueOrThrow: async ({ where }: { where: { id: string } }) => {
        const match = state.matches.get(where.id);
        if (!match) {
          throw Object.assign(new Error(`Match ${where.id} not found`), {
            code: "P2025",
          });
        }
        return cloneMatch(match);
      },
      create: async ({
        data,
      }: {
        data: {
          shareSlug: string;
          creatorId: string;
          mode: string;
          arenaId: string;
          formatId: string;
          stageTheme: string;
          judgePersonaId: string;
          judgeProvider: string;
          judgeModelId?: string | null;
          topic: string;
          status: string;
          totalRounds: number;
          contestants: {
            create: Array<{
              slotIndex: number;
              mascotId: string;
              displayName: string;
              provider: string;
              modelId: string;
            }>;
          };
        };
      }) => {
        const now = new Date();
        const matchId = nextId("match");
        const contestants: FakeContestant[] = data.contestants.create.map(
          (c) => ({
            id: nextId("contestant"),
            matchId,
            slotIndex: c.slotIndex,
            mascotId: c.mascotId,
            displayName: c.displayName,
            provider: c.provider,
            modelId: c.modelId,
            totalScore: 0,
          })
        );
        const created: MatchWithDetails = {
          id: matchId,
          shareSlug: data.shareSlug,
          creatorId: data.creatorId,
          mode: data.mode,
          arenaId: data.arenaId,
          formatId: data.formatId,
          stageTheme: data.stageTheme,
          judgePersonaId: data.judgePersonaId,
          judgeProvider: data.judgeProvider,
          judgeModelId: data.judgeModelId ?? null,
          topic: data.topic,
          status: data.status,
          totalRounds: data.totalRounds,
          winnerContestantId: null,
          createdAt: now,
          updatedAt: now,
          contestants,
          rounds: [],
        };
        state.matches.set(matchId, created);
        return cloneMatch(created);
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: { status?: string; winnerContestantId?: string | null };
      }) => {
        const match = state.matches.get(where.id);
        if (!match) throw new Error(`Match ${where.id} not found`);
        if (data.status !== undefined) match.status = data.status;
        if (data.winnerContestantId !== undefined) {
          match.winnerContestantId = data.winnerContestantId;
        }
        match.updatedAt = new Date();
        return cloneMatch(match);
      },
    },
    matchContestant: {
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: { totalScore?: number };
      }) => {
        const contestant = findContestantById(where.id);
        if (!contestant) throw new Error(`Contestant ${where.id} not found`);
        if (data.totalScore !== undefined) {
          contestant.totalScore = data.totalScore;
        }
        return { ...contestant };
      },
    },
    matchRound: {
      create: async ({
        data,
      }: {
        data: {
          matchId: string;
          roundNumber: number;
          prompt: string;
          status: string;
          judgeDecision?: string | null;
          judgeSummary?: string | null;
          nextPromptSuggestion?: string | null;
          responses: {
            create: Array<{
              contestantId: string;
              content: string;
              wordCount: number;
              isRefusalFallback: boolean;
              aiScore?: number | null;
              aiNotes?: string | null;
              isRoundWinner?: boolean;
            }>;
          };
        };
      }) => {
        const match = state.matches.get(data.matchId);
        if (!match) throw new Error(`Match ${data.matchId} not found`);
        const now = new Date();
        const roundId = nextId("round");
        const responses: FakeResponse[] = data.responses.create.map((r) => ({
          id: nextId("resp"),
          roundId,
          contestantId: r.contestantId,
          content: r.content,
          wordCount: r.wordCount,
          isRefusalFallback: r.isRefusalFallback,
          aiScore: r.aiScore ?? null,
          aiNotes: r.aiNotes ?? null,
          isRoundWinner: r.isRoundWinner ?? false,
          createdAt: now,
        }));
        const round: FakeRound = {
          id: roundId,
          matchId: data.matchId,
          roundNumber: data.roundNumber,
          prompt: data.prompt,
          status: data.status,
          judgeDecision: data.judgeDecision ?? null,
          judgeSummary: data.judgeSummary ?? null,
          nextPromptSuggestion: data.nextPromptSuggestion ?? null,
          createdAt: now,
          responses,
          humanJudgments: [],
        };
        match.rounds.push(round);
        return round;
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: {
          status?: string;
          judgeDecision?: string | null;
          nextPromptSuggestion?: string | null;
          judgeSummary?: string | null;
        };
      }) => {
        const round = findRoundById(where.id);
        if (!round) throw new Error(`Round ${where.id} not found`);
        if (data.status !== undefined) round.status = data.status;
        if (data.judgeDecision !== undefined) {
          round.judgeDecision = data.judgeDecision;
        }
        if (data.nextPromptSuggestion !== undefined) {
          round.nextPromptSuggestion = data.nextPromptSuggestion;
        }
        if (data.judgeSummary !== undefined) {
          round.judgeSummary = data.judgeSummary;
        }
        return round;
      },
    },
    roundResponse: {
      updateMany: async ({
        where,
        data,
      }: {
        where: { roundId: string; contestantId: string };
        data: { isRoundWinner?: boolean };
      }) => {
        const round = findRoundById(where.roundId);
        if (!round) return { count: 0 };
        let count = 0;
        for (const response of round.responses) {
          if (response.contestantId === where.contestantId) {
            if (data.isRoundWinner !== undefined) {
              response.isRoundWinner = data.isRoundWinner;
            }
            count += 1;
          }
        }
        return { count };
      },
    },
    humanJudgment: {
      create: async ({
        data,
      }: {
        data: {
          roundId: string;
          judgeUserId: string;
          winnerContestantId: string;
          whyTags: string[];
          comment: string | null;
        };
      }) => {
        const round = findRoundById(data.roundId);
        if (!round) throw new Error(`Round ${data.roundId} not found`);
        const judgment: FakeJudgment = {
          id: nextId("judgment"),
          roundId: data.roundId,
          judgeUserId: data.judgeUserId,
          winnerContestantId: data.winnerContestantId,
          whyTags: [...data.whyTags],
          comment: data.comment,
          createdAt: new Date(),
        };
        round.humanJudgments.push(judgment);
        return judgment;
      },
    },
  };

  const $transaction = async <TResult>(
    operation: (client: typeof tx) => Promise<TResult>
  ): Promise<TResult> => {
    const snapshot = cloneState(state);
    try {
      return await operation(tx);
    } catch (error) {
      state = snapshot;
      throw error;
    }
  };

  return {
    db: {
      match: tx.match,
      $transaction,
    } as unknown as MatchDbClient,
    getUser: (id: string) => ({ ...requireUser(id) }),
    getRawMatch: (id: string) => state.matches.get(id),
    listRawMatches: () => [...state.matches.values()],
  };
}
