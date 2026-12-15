import type Stripe from "stripe";
import { describe, expect, it } from "vitest";

import { CREDIT_REASONS, CreditUserNotFoundError } from "@/lib/credits";
import {
  buildCheckoutLineItem,
  CREDIT_PACK_IDS,
  CREDIT_PACK_LIST,
  getCreditPack,
  getStripeClient,
  getStripeWebhookSecret,
  isCreditPackId,
  processStripeWebhookEvent,
  StripeNotConfiguredError,
  StripeWebhookMetadataError,
  type StripeWebhookDbClient,
} from "@/lib/stripe";

type FakeUser = {
  id: string;
  creditBalance: number;
};

type FakeLedgerEntry = {
  userId: string;
  delta: number;
  balanceAfter: number;
  reason: string;
  referenceId: string | null;
  idempotencyKey: string;
};

type FakeWebhookEvent = {
  id: string;
  provider: string;
  externalEventId: string;
};

type FakeState = {
  users: Map<string, FakeUser>;
  ledger: FakeLedgerEntry[];
  processedEvents: FakeWebhookEvent[];
};

function cloneState(state: FakeState): FakeState {
  return {
    users: new Map([...state.users].map(([id, user]) => [id, { ...user }])),
    ledger: state.ledger.map((entry) => ({ ...entry })),
    processedEvents: state.processedEvents.map((row) => ({ ...row })),
  };
}

function uniqueViolation(field: string): Error {
  return Object.assign(new Error(`Unique constraint failed on ${field}`), {
    code: "P2002",
  });
}

function createFakeStripeWebhookDb(
  users: FakeUser[],
  options: { hasStaleEventReads?: boolean } = {}
) {
  let state: FakeState = {
    users: new Map(users.map((user) => [user.id, { ...user }])),
    ledger: [],
    processedEvents: [],
  };
  let queue: Promise<unknown> = Promise.resolve();

  const tx = {
    processedWebhookEvent: {
      findUnique: async ({ where }: { where: { externalEventId: string } }) => {
        if (options.hasStaleEventReads) {
          return null;
        }
        const match = state.processedEvents.find(
          (row) => row.externalEventId === where.externalEventId
        );
        return match ? { id: match.id } : null;
      },
      create: async ({
        data,
      }: {
        data: { provider: string; externalEventId: string };
      }) => {
        const exists = state.processedEvents.some(
          (row) => row.externalEventId === data.externalEventId
        );
        if (exists) {
          throw uniqueViolation("externalEventId");
        }
        const created: FakeWebhookEvent = {
          id: `pwe_${state.processedEvents.length + 1}`,
          provider: data.provider,
          externalEventId: data.externalEventId,
        };
        state.processedEvents.push(created);
        return created;
      },
    },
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
        data: { creditBalance?: { increment?: number } };
      }) => {
        const user = state.users.get(where.id);
        if (!user) {
          throw Object.assign(new Error(`User ${where.id} not found`), {
            code: "P2025",
          });
        }
        user.creditBalance += data.creditBalance?.increment ?? 0;
        return { ...user };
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
          throw uniqueViolation("idempotencyKey");
        }
        state.ledger.push({ ...data });
        return { ...data };
      },
    },
  };

  const db = {
    $transaction: <TResult>(
      operation: (client: typeof tx) => Promise<TResult>
    ): Promise<TResult> => {
      const next = queue.then(async () => {
        const snapshot = cloneState(state);
        try {
          return await operation(tx);
        } catch (error) {
          state = snapshot;
          throw error;
        }
      });
      queue = next.then(
        () => undefined,
        () => undefined
      );
      return next;
    },
  } as unknown as StripeWebhookDbClient;

  return {
    db,
    getBalance: (userId: string) => state.users.get(userId)?.creditBalance ?? 0,
    getLedger: () => state.ledger.map((row) => ({ ...row })),
    getProcessedEvents: () => state.processedEvents.map((row) => ({ ...row })),
  };
}

function makeCheckoutCompletedEvent(
  overrides: {
    eventId?: string;
    sessionId?: string;
    paymentStatus?: Stripe.Checkout.Session.PaymentStatus;
    metadata?: Record<string, string> | null;
  } = {}
): Stripe.Event {
  return {
    id: overrides.eventId ?? "evt_checkout_1",
    object: "event",
    api_version: "2026-03-25.dahlia",
    created: 1_765_000_000,
    livemode: false,
    pending_webhooks: 1,
    request: null,
    type: "checkout.session.completed",
    data: {
      object: {
        id: overrides.sessionId ?? "cs_test_1",
        object: "checkout.session",
        payment_status: overrides.paymentStatus ?? "paid",
        metadata:
          overrides.metadata !== undefined
            ? overrides.metadata
            : {
                userId: "user_1",
                packId: "starter-50",
                credits: "50",
              },
      } as Stripe.Checkout.Session,
    },
  } as Stripe.Event;
}

describe("credit packs & Stripe client helpers", () => {
  it("should expose the Starter Brawl ($5 / 50) and Main Event ($10 / 120) packs", () => {
    expect(CREDIT_PACK_IDS).toEqual(["starter-50", "main-event-120"]);
    expect(CREDIT_PACK_LIST).toHaveLength(2);
    expect(getCreditPack("starter-50")).toMatchObject({
      name: "Starter Brawl",
      amountCents: 500,
      credits: 50,
      isFeatured: false,
    });
    expect(getCreditPack("main-event-120")).toMatchObject({
      name: "Main Event",
      amountCents: 1000,
      credits: 120,
      isFeatured: true,
    });
    expect(isCreditPackId("starter-50")).toBe(true);
    expect(isCreditPackId("unknown-pack")).toBe(false);
  });

  it("should build inline price_data when Stripe Price ID env vars are omitted and use Price ID when set", () => {
    const starter = getCreditPack("starter-50");
    const mainEvent = getCreditPack("main-event-120");

    expect(buildCheckoutLineItem(starter, { NODE_ENV: "test" })).toEqual({
      quantity: 1,
      price_data: {
        currency: "usd",
        unit_amount: 500,
        product_data: {
          name: "Starter Brawl — 50 Fight Credits",
          description: "Perfect for weekend roast nights",
        },
      },
    });

    expect(
      buildCheckoutLineItem(mainEvent, {
        NODE_ENV: "test",
        STRIPE_PRICE_MAIN_EVENT_120: "price_live_main_120",
      })
    ).toEqual({
      price: "price_live_main_120",
      quantity: 1,
    });
  });

  it("should throw StripeNotConfiguredError when Stripe credentials are missing", () => {
    expect(() => getStripeClient({ NODE_ENV: "test" })).toThrow(
      StripeNotConfiguredError
    );
    expect(() => getStripeWebhookSecret({ NODE_ENV: "test" })).toThrow(
      StripeNotConfiguredError
    );
  });
});

describe("processStripeWebhookEvent", () => {
  it("should credit purchased packs atomically and record ProcessedWebhookEvent", async () => {
    const fake = createFakeStripeWebhookDb([
      { id: "user_1", creditBalance: 3 },
    ]);

    const result = await processStripeWebhookEvent(
      makeCheckoutCompletedEvent({
        eventId: "evt_main_1",
        sessionId: "cs_main_1",
        metadata: {
          userId: "user_1",
          packId: "main-event-120",
          credits: "120",
        },
      }),
      fake.db
    );

    expect(result).toEqual({
      status: "processed",
      eventId: "evt_main_1",
      userId: "user_1",
      packId: "main-event-120",
      credits: 120,
      balance: 123,
    });
    expect(fake.getBalance("user_1")).toBe(123);
    expect(fake.getProcessedEvents()).toEqual([
      expect.objectContaining({
        provider: "stripe",
        externalEventId: "evt_main_1",
      }),
    ]);
    expect(fake.getLedger()).toEqual([
      expect.objectContaining({
        userId: "user_1",
        delta: 120,
        balanceAfter: 123,
        reason: CREDIT_REASONS.purchase,
        referenceId: "cs_main_1",
        idempotencyKey: "stripe:evt_main_1",
      }),
    ]);
  });

  it("should credit the user only once when the same event is delivered twice or concurrently", async () => {
    const fake = createFakeStripeWebhookDb([
      { id: "user_1", creditBalance: 2 },
    ]);
    const event = makeCheckoutCompletedEvent({ eventId: "evt_dup_1" });

    const first = await processStripeWebhookEvent(event, fake.db);
    const second = await processStripeWebhookEvent(event, fake.db);

    expect(first).toMatchObject({ status: "processed", balance: 52 });
    expect(second).toEqual({ status: "duplicate", eventId: "evt_dup_1" });
    expect(fake.getBalance("user_1")).toBe(52);
    expect(fake.getLedger()).toHaveLength(1);
    expect(fake.getProcessedEvents()).toHaveLength(1);

    const raceFake = createFakeStripeWebhookDb(
      [{ id: "user_1", creditBalance: 2 }],
      { hasStaleEventReads: true }
    );
    const [raceA, raceB] = await Promise.all([
      processStripeWebhookEvent(event, raceFake.db),
      processStripeWebhookEvent(event, raceFake.db),
    ]);

    expect([raceA.status, raceB.status].sort()).toEqual([
      "duplicate",
      "processed",
    ]);
    expect(raceFake.getBalance("user_1")).toBe(52);
    expect(raceFake.getLedger()).toHaveLength(1);
    expect(raceFake.getProcessedEvents()).toHaveLength(1);
  });

  it("should ignore unrelated Stripe event types and unpaid checkout sessions", async () => {
    const fake = createFakeStripeWebhookDb([
      { id: "user_1", creditBalance: 3 },
    ]);

    const unrelated = await processStripeWebhookEvent(
      {
        id: "evt_other_1",
        type: "payment_intent.succeeded",
        data: { object: {} },
      } as unknown as Stripe.Event,
      fake.db
    );
    const unpaid = await processStripeWebhookEvent(
      makeCheckoutCompletedEvent({
        eventId: "evt_unpaid_1",
        paymentStatus: "unpaid",
      }),
      fake.db
    );

    expect(unrelated).toEqual({
      status: "ignored",
      eventId: "evt_other_1",
      reason: "unhandled_event:payment_intent.succeeded",
    });
    expect(unpaid).toEqual({
      status: "ignored",
      eventId: "evt_unpaid_1",
      reason: "payment_status:unpaid",
    });
    expect(fake.getBalance("user_1")).toBe(3);
    expect(fake.getProcessedEvents()).toHaveLength(0);
  });

  it("should reject mismatched credit counts or missing metadata and roll back on missing user", async () => {
    const fake = createFakeStripeWebhookDb([
      { id: "user_1", creditBalance: 0 },
    ]);

    await expect(
      processStripeWebhookEvent(
        makeCheckoutCompletedEvent({
          metadata: {
            userId: "user_1",
            packId: "starter-50",
            credits: "999",
          },
        }),
        fake.db
      )
    ).rejects.toBeInstanceOf(StripeWebhookMetadataError);

    await expect(
      processStripeWebhookEvent(
        makeCheckoutCompletedEvent({ metadata: null }),
        fake.db
      )
    ).rejects.toBeInstanceOf(StripeWebhookMetadataError);

    await expect(
      processStripeWebhookEvent(
        makeCheckoutCompletedEvent({
          eventId: "evt_missing_user",
          metadata: {
            userId: "ghost_user",
            packId: "starter-50",
            credits: "50",
          },
        }),
        fake.db
      )
    ).rejects.toBeInstanceOf(CreditUserNotFoundError);
    expect(fake.getProcessedEvents()).toHaveLength(0);
  });
});
