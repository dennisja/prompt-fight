import type { PrismaClient } from "@prisma/client";
import { describe, expect, it } from "vitest";

import { getPrismaClient, prisma } from "@/lib/db";

describe("db client", () => {
  it("should expose delegates for all auth, credit, webhook, match, and preference models", () => {
    expect(typeof prisma.$transaction).toBe("function");
    expect(prisma.user).toBeDefined();
    expect(prisma.session).toBeDefined();
    expect(prisma.account).toBeDefined();
    expect(prisma.verification).toBeDefined();
    expect(prisma.creditLedgerEntry).toBeDefined();
    expect(prisma.processedWebhookEvent).toBeDefined();
    expect(prisma.match).toBeDefined();
    expect(prisma.matchContestant).toBeDefined();
    expect(prisma.matchRound).toBeDefined();
    expect(prisma.roundResponse).toBeDefined();
    expect(prisma.humanJudgment).toBeDefined();
    expect(prisma.judgeOverrule).toBeDefined();
    expect(prisma.modelGuess).toBeDefined();
  });

  it("should cache and reuse the PrismaClient instance on the global store outside production", () => {
    const store: { prismaGlobal?: PrismaClient } = {};

    const first = getPrismaClient({ NODE_ENV: "development" }, store);
    const second = getPrismaClient({ NODE_ENV: "development" }, store);

    expect(store.prismaGlobal).toBe(first);
    expect(second).toBe(first);
  });

  it("should not cache a new PrismaClient on the global store in production", () => {
    const store: { prismaGlobal?: PrismaClient } = {};

    const first = getPrismaClient({ NODE_ENV: "production" }, store);
    const second = getPrismaClient({ NODE_ENV: "production" }, store);

    expect(store.prismaGlobal).toBeUndefined();
    expect(first).not.toBe(second);
  });

  it("should reject invalid DATABASE_URL values when constructing a client", () => {
    expect(() =>
      getPrismaClient(
        {
          NODE_ENV: "test",
          DATABASE_URL: "mysql://root:pass@localhost:3306/wrong_driver",
        },
        {}
      )
    ).toThrow(/DATABASE_URL/);
  });
});
