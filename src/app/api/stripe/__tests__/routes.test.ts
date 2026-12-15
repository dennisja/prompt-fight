import Stripe from "stripe";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { UnauthorizedError } from "@/lib/auth/session";
import {
  StripeNotConfiguredError,
  type StripeWebhookDbClient,
} from "@/lib/stripe";

const {
  mockRequireUser,
  mockCreateCheckoutSession,
  mockGetStripeClient,
  mockGetStripeWebhookSecret,
  mockProcessStripeWebhookEvent,
} = vi.hoisted(() => ({
  mockRequireUser: vi.fn(),
  mockCreateCheckoutSession: vi.fn(),
  mockGetStripeClient: vi.fn(),
  mockGetStripeWebhookSecret: vi.fn(),
  mockProcessStripeWebhookEvent: vi.fn(),
}));

vi.mock("@/lib/auth/session", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/auth/session")>();
  return {
    ...original,
    requireUser: mockRequireUser,
  };
});

vi.mock("@/lib/stripe", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/stripe")>();
  return {
    ...original,
    getStripeClient: mockGetStripeClient,
    getStripeWebhookSecret: mockGetStripeWebhookSecret,
    processStripeWebhookEvent: mockProcessStripeWebhookEvent,
  };
});

import { POST as postCheckout } from "@/app/api/stripe/checkout/route";
import { POST as postWebhook } from "@/app/api/webhooks/stripe/route";
import { processStripeWebhookEvent as realProcessStripeWebhookEvent } from "@/lib/stripe/webhook";

const TEST_WEBHOOK_SECRET = "whsec_test_promptfight_signing_secret";

function makeCheckoutRequest(
  body: unknown,
  headers: Record<string, string> = {}
): Request {
  return new Request("http://localhost:3000/api/stripe/checkout", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "http://localhost:3000",
      ...headers,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function makeSignedWebhookRequest(
  payload: string,
  signature?: string
): Request {
  const headers: Record<string, string> = {
    "content-type": "application/json",
    origin: "https://hooks.stripe.com",
  };
  if (signature !== undefined) {
    headers["stripe-signature"] = signature;
  }
  return new Request("http://localhost:3000/api/webhooks/stripe", {
    method: "POST",
    headers,
    body: payload,
  });
}

function createInMemoryWebhookDb(initialBalance: number) {
  let balance = initialBalance;
  const processedEventIds = new Set<string>();
  const ledgerKeys = new Set<string>();

  const tx = {
    processedWebhookEvent: {
      findUnique: async ({ where }: { where: { externalEventId: string } }) =>
        processedEventIds.has(where.externalEventId)
          ? { id: where.externalEventId }
          : null,
      create: async ({ data }: { data: { externalEventId: string } }) => {
        if (processedEventIds.has(data.externalEventId)) {
          throw Object.assign(new Error("Duplicate"), { code: "P2002" });
        }
        processedEventIds.add(data.externalEventId);
        return { id: data.externalEventId };
      },
    },
    user: {
      findUnique: async ({ where }: { where: { id: string } }) =>
        where.id === "user_42"
          ? { id: "user_42", creditBalance: balance }
          : null,
      update: async ({
        data,
      }: {
        data: { creditBalance?: { increment?: number } };
      }) => {
        balance += data.creditBalance?.increment ?? 0;
        return { creditBalance: balance };
      },
    },
    creditLedgerEntry: {
      findUnique: async ({ where }: { where: { idempotencyKey: string } }) =>
        ledgerKeys.has(where.idempotencyKey)
          ? { id: where.idempotencyKey }
          : null,
      create: async ({ data }: { data: { idempotencyKey: string } }) => {
        ledgerKeys.add(data.idempotencyKey);
        return data;
      },
    },
  };

  return {
    db: {
      $transaction: async <TResult>(
        operation: (client: typeof tx) => Promise<TResult>
      ) => operation(tx),
    } as unknown as StripeWebhookDbClient,
    getBalance: () => balance,
    getProcessedCount: () => processedEventIds.size,
  };
}

describe("POST /api/stripe/checkout", () => {
  const realStripe = new Stripe("sk_test_promptfight_unit");

  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireUser.mockResolvedValue({
      id: "user_42",
      name: "Arena Host",
      email: "host@promptfight.gg",
      image: null,
      creditBalance: 3,
      mode2JudgedRoundsCount: 0,
    });
    mockCreateCheckoutSession.mockResolvedValue({
      id: "cs_test_session_1",
      url: "https://checkout.stripe.com/c/pay/cs_test_session_1",
    });
    mockGetStripeClient.mockReturnValue({
      checkout: {
        sessions: {
          create: mockCreateCheckoutSession,
        },
      },
      webhooks: realStripe.webhooks,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should reject cross-origin requests with 403 and unauthenticated requests with 401", async () => {
    const forbidden = await postCheckout(
      makeCheckoutRequest(
        { packId: "starter-50" },
        { origin: "https://evil.example" }
      )
    );
    expect(forbidden.status).toBe(403);
    expect(mockRequireUser).not.toHaveBeenCalled();

    mockRequireUser.mockRejectedValueOnce(new UnauthorizedError());
    const unauth = await postCheckout(
      makeCheckoutRequest({ packId: "starter-50" })
    );
    expect(unauth.status).toBe(401);
  });

  it("should validate packId and return 400 on unknown packs or malformed JSON", async () => {
    const badPack = await postCheckout(
      makeCheckoutRequest({ packId: "mega-9999" })
    );
    expect(badPack.status).toBe(400);
    await expect(badPack.json()).resolves.toMatchObject({
      code: "STRIPE_CHECKOUT_VALIDATION_ERROR",
    });

    const badJson = await postCheckout(makeCheckoutRequest("{not-json"));
    expect(badJson.status).toBe(400);
    await expect(badJson.json()).resolves.toMatchObject({
      code: "INVALID_JSON",
    });
  });

  it("should create a Checkout Session with userId, packId, and credits metadata for both packs", async () => {
    const starterRes = await postCheckout(
      makeCheckoutRequest({ packId: "starter-50" })
    );
    expect(starterRes.status).toBe(200);
    await expect(starterRes.json()).resolves.toEqual({
      url: "https://checkout.stripe.com/c/pay/cs_test_session_1",
      sessionId: "cs_test_session_1",
    });
    expect(mockCreateCheckoutSession).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: "payment",
        client_reference_id: "user_42",
        customer_email: "host@promptfight.gg",
        metadata: {
          userId: "user_42",
          packId: "starter-50",
          credits: "50",
        },
        success_url: "http://localhost:3000/credits?checkout=success",
        cancel_url: "http://localhost:3000/credits?checkout=cancelled",
      })
    );

    const mainEventRes = await postCheckout(
      makeCheckoutRequest({ packId: "main-event-120" })
    );
    expect(mainEventRes.status).toBe(200);
    expect(mockCreateCheckoutSession).toHaveBeenLastCalledWith(
      expect.objectContaining({
        metadata: {
          userId: "user_42",
          packId: "main-event-120",
          credits: "120",
        },
      })
    );
  });

  it("should return 503 when Stripe is not configured", async () => {
    mockGetStripeClient.mockImplementationOnce(() => {
      throw new StripeNotConfiguredError();
    });

    const res = await postCheckout(
      makeCheckoutRequest({ packId: "starter-50" })
    );

    expect(res.status).toBe(503);
    await expect(res.json()).resolves.toMatchObject({
      code: "STRIPE_NOT_CONFIGURED",
    });
  });
});

describe("POST /api/webhooks/stripe", () => {
  const realStripe = new Stripe("sk_test_promptfight_unit");

  beforeEach(() => {
    vi.clearAllMocks();
    mockGetStripeClient.mockReturnValue(realStripe);
    mockGetStripeWebhookSecret.mockReturnValue(TEST_WEBHOOK_SECRET);
  });

  it("should return 400 when stripe-signature header is missing or invalid", async () => {
    const missingSig = await postWebhook(makeSignedWebhookRequest("{}"));
    expect(missingSig.status).toBe(400);
    await expect(missingSig.json()).resolves.toMatchObject({
      code: "STRIPE_SIGNATURE_MISSING",
    });

    const invalidSig = await postWebhook(
      makeSignedWebhookRequest('{"id":"evt_bad"}', "t=12345,v1=invalid_hmac")
    );
    expect(invalidSig.status).toBe(400);
    await expect(invalidSig.json()).resolves.toMatchObject({
      code: "STRIPE_SIGNATURE_INVALID",
    });
    expect(mockProcessStripeWebhookEvent).not.toHaveBeenCalled();
  });

  it("should verify a signed checkout.session.completed event and credit the user only once on replay", async () => {
    const fakeDb = createInMemoryWebhookDb(3);
    mockProcessStripeWebhookEvent.mockImplementation((event: Stripe.Event) =>
      realProcessStripeWebhookEvent(event, fakeDb.db)
    );

    const payload = JSON.stringify({
      id: "evt_signed_replay_1",
      object: "event",
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_test_signed_1",
          object: "checkout.session",
          payment_status: "paid",
          metadata: {
            userId: "user_42",
            packId: "starter-50",
            credits: "50",
          },
        },
      },
    });
    const signature = realStripe.webhooks.generateTestHeaderString({
      payload,
      secret: TEST_WEBHOOK_SECRET,
    });

    const first = await postWebhook(
      makeSignedWebhookRequest(payload, signature)
    );
    const replay = await postWebhook(
      makeSignedWebhookRequest(payload, signature)
    );

    expect(first.status).toBe(200);
    await expect(first.json()).resolves.toEqual({
      received: true,
      status: "processed",
    });

    expect(replay.status).toBe(200);
    await expect(replay.json()).resolves.toEqual({
      received: true,
      status: "duplicate",
    });

    expect(fakeDb.getBalance()).toBe(53);
    expect(fakeDb.getProcessedCount()).toBe(1);
    expect(mockRequireUser).not.toHaveBeenCalled();
  });

  it("should return 503 when Stripe webhook secret is not configured", async () => {
    mockGetStripeWebhookSecret.mockImplementationOnce(() => {
      throw new StripeNotConfiguredError();
    });

    const res = await postWebhook(
      makeSignedWebhookRequest("{}", "t=123,v1=abc")
    );

    expect(res.status).toBe(503);
    await expect(res.json()).resolves.toMatchObject({
      code: "STRIPE_NOT_CONFIGURED",
    });
  });
});
