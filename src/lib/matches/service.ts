import { randomBytes } from "node:crypto";
import type { Prisma, PrismaClient } from "@prisma/client";

import { assignMatchLineup } from "@/lib/ai";
import { getArenaPack, validateMatchTopic } from "@/lib/arenas";
import { spendMatchCredit } from "@/lib/credits";
import {
  MATCH_CREDIT_COST,
  type CreditTransactionRunner,
} from "@/lib/credits/types";
import { prisma } from "@/lib/db";

import { MatchValidationError } from "./errors";
import { CreateMatchSchema, type CreateMatchInput } from "./schemas";
import {
  MATCH_DETAILS_INCLUDE,
  serializeMatchForClient,
  type SerializedMatch,
} from "./serializer";

export type MatchDbClient = Pick<PrismaClient, "match" | "$transaction">;

export type CreateMatchDeps = {
  db?: MatchDbClient;
  rng?: () => number;
  generateSlug?: () => string;
};

export type CreateMatchResult = {
  match: SerializedMatch;
  creditsSpent: number;
  creditBalance?: number;
};

export type GetMatchOptions = {
  canRevealProviders?: boolean;
  db?: Pick<PrismaClient, "match">;
};

const SHARE_SLUG_LENGTH = 10;

export function generateShareSlug(): string {
  return randomBytes(8).toString("base64url").slice(0, SHARE_SLUG_LENGTH);
}

/**
 * Adapts an active Prisma transaction client so credit ledger helpers run
 * inside the caller's outer transaction and roll back atomically on error.
 */
export function asTransactionRunner(
  tx: Prisma.TransactionClient
): CreditTransactionRunner {
  return {
    $transaction: <TResult>(
      operation: (client: Prisma.TransactionClient) => Promise<TResult>
    ) => operation(tx),
  } as unknown as CreditTransactionRunner;
}

/**
 * Validates match setup and safety rules, assigns 3 masked contestants plus a
 * 4th-provider AI Judge, and atomically deducts 1 credit for Mode 1 matches
 * (Mode 2 human-judge matches cost 0 credits).
 */
export async function createMatch(
  userId: string,
  rawInput: unknown,
  deps: CreateMatchDeps = {}
): Promise<CreateMatchResult> {
  const parsed = CreateMatchSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new MatchValidationError(
      parsed.error.issues[0]?.message ?? "Invalid match configuration.",
      parsed.error.issues
    );
  }

  const input: CreateMatchInput = parsed.data;
  const topicCheck = validateMatchTopic({
    formatId: input.formatId,
    topic: input.topic,
  });
  if (!topicCheck.ok) {
    throw new MatchValidationError(topicCheck.reason);
  }

  const arena = getArenaPack(input.arenaId);
  const stageTheme = input.stageTheme ?? arena.defaultStageTheme;
  const judgePersonaId = input.judgePersonaId ?? arena.defaultJudgePersonaId;
  const lineup = assignMatchLineup(deps.rng);
  const shareSlug = (deps.generateSlug ?? generateShareSlug)();
  const db = deps.db ?? prisma;

  const { created, creditBalance } = await db.$transaction(async (tx) => {
    const match = await tx.match.create({
      data: {
        shareSlug,
        creatorId: userId,
        mode: input.mode,
        arenaId: input.arenaId,
        formatId: input.formatId,
        stageTheme,
        judgePersonaId,
        judgeProvider: lineup.judge.provider,
        judgeModelId: lineup.judge.modelId,
        topic: topicCheck.sanitizedTopic,
        status: "in_progress",
        totalRounds: input.totalRounds,
        contestants: {
          create: lineup.contestants.map((contestant) => ({
            slotIndex: contestant.slotIndex,
            mascotId: contestant.mascotId,
            displayName: contestant.displayName,
            provider: contestant.provider,
            modelId: contestant.modelId,
          })),
        },
      },
      include: MATCH_DETAILS_INCLUDE,
    });

    if (input.mode === "autonomous") {
      const ledgerResult = await spendMatchCredit(
        userId,
        match.id,
        asTransactionRunner(tx)
      );
      return { created: match, creditBalance: ledgerResult.balance };
    }

    return { created: match, creditBalance: undefined };
  });

  return {
    match: serializeMatchForClient(created, { canRevealProviders: false }),
    creditsSpent: input.mode === "autonomous" ? MATCH_CREDIT_COST : 0,
    ...(creditBalance !== undefined ? { creditBalance } : {}),
  };
}

/**
 * Loads a match owned by `userId` and returns its client-serialized view, or
 * `null` when missing or owned by someone else.
 */
export async function getMatchForUser(
  userId: string,
  matchId: string,
  options: GetMatchOptions = {}
): Promise<SerializedMatch | null> {
  const db = options.db ?? prisma;
  const match = await db.match.findUnique({
    where: { id: matchId },
    include: MATCH_DETAILS_INCLUDE,
  });

  if (!match || match.creatorId !== userId) {
    return null;
  }

  return serializeMatchForClient(match, {
    canRevealProviders: options.canRevealProviders ?? false,
  });
}
