import type { CreditTransactionRunner } from "@/lib/credits/types";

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

type FakeState = {
  users: Map<string, FakeUser>;
  ledger: FakeLedgerEntry[];
};

type NumberUpdate = { increment?: number; decrement?: number };

type UserData = {
  creditBalance?: NumberUpdate;
  mode2JudgedRoundsCount?: NumberUpdate;
};

type FakeCreditDbOptions = {
  /** Simulates a stale read: the idempotency pre-check never sees existing ledger rows. */
  hasStaleLedgerReads?: boolean;
};

function applyNumberUpdate(current: number, update?: NumberUpdate): number {
  return current + (update?.increment ?? 0) - (update?.decrement ?? 0);
}

function cloneState(state: FakeState): FakeState {
  return {
    users: new Map([...state.users].map(([id, user]) => [id, { ...user }])),
    ledger: state.ledger.map((entry) => ({ ...entry })),
  };
}

function uniqueViolation(): Error {
  return Object.assign(
    new Error("Unique constraint failed on idempotencyKey"),
    { code: "P2002" }
  );
}

/**
 * In-memory stand-in for the Prisma delegates the ledger uses. Transactions are serialized and
 * roll back on error, mirroring Postgres row locking plus the unique `idempotencyKey` index.
 */
export function createFakeCreditDb(
  users: Array<Pick<FakeUser, "id"> & Partial<FakeUser>>,
  { hasStaleLedgerReads = false }: FakeCreditDbOptions = {}
) {
  let state: FakeState = {
    users: new Map(
      users.map((user) => [
        user.id,
        { creditBalance: 0, mode2JudgedRoundsCount: 0, ...user },
      ])
    ),
    ledger: [],
  };
  let queue: Promise<unknown> = Promise.resolve();

  const requireUser = (id: string): FakeUser => {
    const user = state.users.get(id);
    if (!user) {
      throw Object.assign(new Error(`User ${id} not found`), { code: "P2025" });
    }
    return user;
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
        data: UserData;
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
        data: UserData;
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
        if (hasStaleLedgerReads) {
          return null;
        }
        const entry = state.ledger.find(
          (row) => row.idempotencyKey === where.idempotencyKey
        );
        return entry ? { id: entry.idempotencyKey } : null;
      },
      create: async ({ data }: { data: FakeLedgerEntry }) => {
        if (
          state.ledger.some((row) => row.idempotencyKey === data.idempotencyKey)
        ) {
          throw uniqueViolation();
        }
        state.ledger.push({ ...data });
        return { ...data };
      },
    },
  };

  const $transaction = <TResult>(
    operation: (client: typeof tx) => Promise<TResult>
  ) => {
    const run = async () => {
      const snapshot = cloneState(state);
      try {
        return await operation(tx);
      } catch (error) {
        state = snapshot;
        throw error;
      }
    };
    const result = queue.then(run, run);
    queue = result.catch(() => undefined);
    return result;
  };

  return {
    db: { $transaction } as unknown as CreditTransactionRunner,
    getUser: (id: string) => ({ ...requireUser(id) }),
    getLedger: () => state.ledger.map((entry) => ({ ...entry })),
  };
}
