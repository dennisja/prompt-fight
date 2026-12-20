import { describe, expect, it } from "vitest";

import {
  CREDIT_REASONS,
  CreditUserNotFoundError,
  InsufficientCreditsError,
  grantDetectiveBonus,
  grantPurchasedCredits,
  grantSignupCredits,
  recordMode2RoundAndEarnBack,
  spendMatchCredit,
} from "@/lib/credits";

import { createFakeCreditDb } from "./fake-credit-db";

describe("grantSignupCredits", () => {
  it("should grant 3 starter credits with a matching ledger entry", async () => {
    const fake = createFakeCreditDb([{ id: "u1" }]);

    const result = await grantSignupCredits("u1", fake.db);

    expect(result).toEqual({ isApplied: true, balance: 3 });
    expect(fake.getLedger()).toEqual([
      expect.objectContaining({
        userId: "u1",
        delta: 3,
        balanceAfter: 3,
        reason: CREDIT_REASONS.signup,
        idempotencyKey: "signup:u1",
      }),
    ]);
  });

  it("should be a no-op when called twice for the same user", async () => {
    const fake = createFakeCreditDb([{ id: "u1" }]);

    await grantSignupCredits("u1", fake.db);
    const second = await grantSignupCredits("u1", fake.db);

    expect(second).toEqual({ isApplied: false, balance: 3 });
    expect(fake.getUser("u1").creditBalance).toBe(3);
    expect(fake.getLedger()).toHaveLength(1);
  });

  it("should roll back and report a duplicate when a concurrent write wins the unique key race", async () => {
    const fake = createFakeCreditDb([{ id: "u1" }], {
      hasStaleLedgerReads: true,
    });

    const [first, second] = await Promise.all([
      grantSignupCredits("u1", fake.db),
      grantSignupCredits("u1", fake.db),
    ]);

    expect([first.isApplied, second.isApplied].sort()).toEqual([false, true]);
    expect(fake.getUser("u1").creditBalance).toBe(3);
    expect(fake.getLedger()).toHaveLength(1);
  });

  it("should throw CreditUserNotFoundError for an unknown user", async () => {
    const fake = createFakeCreditDb([{ id: "u1" }]);

    await expect(grantSignupCredits("ghost", fake.db)).rejects.toBeInstanceOf(
      CreditUserNotFoundError
    );
    await expect(
      recordMode2RoundAndEarnBack("ghost", "r1", fake.db)
    ).rejects.toBeInstanceOf(CreditUserNotFoundError);
    await expect(
      spendMatchCredit("ghost", "m1", fake.db)
    ).rejects.toBeInstanceOf(CreditUserNotFoundError);
  });
});

describe("spendMatchCredit", () => {
  it("should decrement the balance by 1 and write a -1 match_start entry", async () => {
    const fake = createFakeCreditDb([{ id: "u1", creditBalance: 2 }]);

    const result = await spendMatchCredit("u1", "m1", fake.db);

    expect(result).toEqual({ isApplied: true, balance: 1 });
    expect(fake.getLedger()).toEqual([
      expect.objectContaining({
        delta: -1,
        balanceAfter: 1,
        reason: CREDIT_REASONS.matchStart,
        referenceId: "m1",
        idempotencyKey: "match_start:m1",
      }),
    ]);
  });

  it("should throw InsufficientCreditsError at balance 0 without writing to the ledger", async () => {
    const fake = createFakeCreditDb([{ id: "u1", creditBalance: 0 }]);

    const error = await spendMatchCredit("u1", "m1", fake.db).catch(
      (caught: unknown) => caught
    );

    expect(error).toBeInstanceOf(InsufficientCreditsError);
    expect(error).toMatchObject({
      code: "INSUFFICIENT_CREDITS",
      balance: 0,
      required: 1,
    });
    expect(fake.getUser("u1").creditBalance).toBe(0);
    expect(fake.getLedger()).toHaveLength(0);
  });

  it("should never charge twice for the same match", async () => {
    const fake = createFakeCreditDb([{ id: "u1", creditBalance: 1 }]);

    await spendMatchCredit("u1", "m1", fake.db);
    const retry = await spendMatchCredit("u1", "m1", fake.db);

    expect(retry).toEqual({ isApplied: false, balance: 0 });
    expect(fake.getLedger()).toHaveLength(1);
  });

  it("should allow only one of two concurrent spends when the balance is 1", async () => {
    const fake = createFakeCreditDb([{ id: "u1", creditBalance: 1 }]);

    const results = await Promise.allSettled([
      spendMatchCredit("u1", "m1", fake.db),
      spendMatchCredit("u1", "m2", fake.db),
    ]);

    expect(
      results.filter((result) => result.status === "fulfilled")
    ).toHaveLength(1);
    const rejected = results.find((result) => result.status === "rejected");
    expect(rejected?.status === "rejected" && rejected.reason).toBeInstanceOf(
      InsufficientCreditsError
    );
    expect(fake.getUser("u1").creditBalance).toBe(0);
    expect(fake.getLedger()).toHaveLength(1);
  });
});

describe("recordMode2RoundAndEarnBack", () => {
  it("should grant +1 credit automatically on every 3rd distinct judged round", async () => {
    const fake = createFakeCreditDb([{ id: "u1" }]);

    const results = [];
    for (const roundId of ["r1", "r2", "r3", "r4", "r5", "r6"]) {
      results.push(await recordMode2RoundAndEarnBack("u1", roundId, fake.db));
    }

    expect(results.map((result) => result.hasEarnedCredit)).toEqual([
      false,
      false,
      true,
      false,
      false,
      true,
    ]);
    expect(results.map((result) => result.progress)).toEqual([
      1, 2, 0, 1, 2, 0,
    ]);
    expect(results.at(-1)).toMatchObject({ balance: 2, judgedRoundsCount: 6 });
    const earnBacks = fake
      .getLedger()
      .filter((e) => e.reason === CREDIT_REASONS.mode2EarnBack);
    expect(earnBacks.map((entry) => entry.idempotencyKey)).toEqual([
      "mode2_earn_back:u1:3",
      "mode2_earn_back:u1:6",
    ]);
  });

  it("should not count the same round twice", async () => {
    const fake = createFakeCreditDb([{ id: "u1" }]);

    await recordMode2RoundAndEarnBack("u1", "r1", fake.db);
    await recordMode2RoundAndEarnBack("u1", "r2", fake.db);
    const duplicate = await recordMode2RoundAndEarnBack("u1", "r2", fake.db);

    expect(duplicate).toEqual({
      isApplied: false,
      balance: 0,
      judgedRoundsCount: 2,
      hasEarnedCredit: false,
      progress: 2,
    });
    expect(fake.getUser("u1").mode2JudgedRoundsCount).toBe(2);
  });
});

describe("grantDetectiveBonus", () => {
  it("should award +1 credit only on the user's first perfect sweep", async () => {
    const fake = createFakeCreditDb([{ id: "u1" }]);

    const first = await grantDetectiveBonus("u1", "m1", fake.db);
    const second = await grantDetectiveBonus("u1", "m2", fake.db);

    expect(first).toEqual({ isApplied: true, balance: 1 });
    expect(second).toEqual({ isApplied: false, balance: 1 });
    expect(fake.getLedger()).toEqual([
      expect.objectContaining({
        referenceId: "m1",
        idempotencyKey: "detective_first:u1",
      }),
    ]);
  });
});

describe("grantPurchasedCredits", () => {
  const purchase = {
    userId: "u1",
    credits: 50,
    stripeEventId: "evt_1",
    sessionId: "cs_1",
  };

  it("should credit purchased packs once per Stripe event", async () => {
    const fake = createFakeCreditDb([{ id: "u1", creditBalance: 1 }]);

    const first = await grantPurchasedCredits(purchase, fake.db);
    const replay = await grantPurchasedCredits(purchase, fake.db);

    expect(first).toEqual({ isApplied: true, balance: 51 });
    expect(replay).toEqual({ isApplied: false, balance: 51 });
    expect(fake.getLedger()).toEqual([
      expect.objectContaining({
        delta: 50,
        reason: CREDIT_REASONS.purchase,
        referenceId: "cs_1",
        idempotencyKey: "stripe:evt_1",
      }),
    ]);
  });

  it.each([0, -5, 2.5])(
    "should reject a non-positive or fractional amount (%s)",
    async (credits) => {
      const fake = createFakeCreditDb([{ id: "u1" }]);

      await expect(
        grantPurchasedCredits({ ...purchase, credits }, fake.db)
      ).rejects.toBeInstanceOf(RangeError);
      expect(fake.getLedger()).toHaveLength(0);
    }
  );
});
