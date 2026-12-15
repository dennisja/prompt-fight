import type { Prisma, PrismaClient } from "@prisma/client";

import { prisma } from "@/lib/db";

import { computeRoundOverruleStats, type RoundOverruleStats } from "./overrule";
import {
  MATCH_DETAILS_INCLUDE,
  serializeMatchForClient,
  type SerializedMatch,
} from "./serializer";

export const PUBLIC_REPLAY_INCLUDE = {
  ...MATCH_DETAILS_INCLUDE,
  rounds: {
    orderBy: { roundNumber: "asc" as const },
    include: {
      responses: true,
      humanJudgments: true,
      judgeOverrules: {
        select: {
          voterKey: true,
          pickedContestantId: true,
          agreedWithJudge: true,
        },
      },
    },
  },
} satisfies Prisma.MatchInclude;

export type PublicReplayMatch = {
  match: SerializedMatch;
  overruleStatsByRoundId: Record<string, RoundOverruleStats>;
};

export type PublicReplayDbClient = Pick<PrismaClient, "match">;

/**
 * Loads a completed match by its public `shareSlug` with provider/model
 * identities redacted so replay visitors can play Guess-the-Models before
 * unmasking, alongside per-round Judge vs. Crowd overrule statistics.
 */
export async function getPublicReplayByShareSlug(
  shareSlug: string,
  voterKey?: string | null,
  db: PublicReplayDbClient = prisma
): Promise<PublicReplayMatch | null> {
  const trimmedSlug = shareSlug.trim();
  if (trimmedSlug.length === 0) {
    return null;
  }

  const match = await db.match.findUnique({
    where: { shareSlug: trimmedSlug },
    include: PUBLIC_REPLAY_INCLUDE,
  });

  if (!match || match.status !== "completed") {
    return null;
  }

  const serialized = serializeMatchForClient(match, {
    canRevealProviders: false,
  });

  const overruleStatsByRoundId: Record<string, RoundOverruleStats> = {};
  for (const round of match.rounds) {
    overruleStatsByRoundId[round.id] = computeRoundOverruleStats(
      round.id,
      round.judgeOverrules,
      voterKey
    );
  }

  return {
    match: serialized,
    overruleStatsByRoundId,
  };
}
