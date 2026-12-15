import type { PrismaClient } from "@prisma/client";
import { z } from "zod";

import { prisma } from "@/lib/db";

import {
  MatchConflictError,
  MatchNotFoundError,
  MatchValidationError,
} from "./errors";

export const SubmitJudgeOverruleSchema = z.object({
  roundId: z.string().trim().min(1, "Round ID is required."),
  pickedContestantId: z
    .string()
    .trim()
    .min(1, "Picked contestant ID is required."),
});

export type SubmitJudgeOverruleInput = z.infer<
  typeof SubmitJudgeOverruleSchema
>;

export type OverruleVoteRecord = {
  voterKey: string;
  pickedContestantId: string;
  agreedWithJudge: boolean;
};

export type RoundOverruleStats = {
  roundId: string;
  totalVotes: number;
  agreedVotes: number;
  agreementPercent: number | null;
  votesByContestantId: Record<string, number>;
  viewerPickContestantId: string | null;
};

export type SubmitJudgeOverruleParams = {
  matchId: string;
  roundId?: string;
  pickedContestantId?: string;
  userId?: string | null;
  voterKey: string;
  input?: unknown;
};

export type SubmitJudgeOverruleResult = RoundOverruleStats & {
  matchId: string;
  agreedWithJudge: boolean;
};

export type OverruleDbClient = Pick<PrismaClient, "match" | "judgeOverrule">;

/**
 * Aggregates crowd overrule votes for a single round into live Judge vs. Crowd
 * agreement metrics and optional viewer pick highlighting.
 */
export function computeRoundOverruleStats(
  roundId: string,
  votes: readonly OverruleVoteRecord[],
  viewerVoterKey?: string | null
): RoundOverruleStats {
  const votesByContestantId: Record<string, number> = {};
  let agreedVotes = 0;
  let viewerPickContestantId: string | null = null;

  for (const vote of votes) {
    votesByContestantId[vote.pickedContestantId] =
      (votesByContestantId[vote.pickedContestantId] ?? 0) + 1;
    if (vote.agreedWithJudge) {
      agreedVotes += 1;
    }
    if (viewerVoterKey && vote.voterKey === viewerVoterKey) {
      viewerPickContestantId = vote.pickedContestantId;
    }
  }

  const totalVotes = votes.length;
  const agreementPercent =
    totalVotes > 0 ? Math.round((agreedVotes / totalVotes) * 100) : null;

  return {
    roundId,
    totalVotes,
    agreedVotes,
    agreementPercent,
    votesByContestantId,
    viewerPickContestantId,
  };
}

/**
 * Records or updates a 1-tap crowd overrule vote for a completed match round,
 * deduped by `(roundId, voterKey)`, and returns updated live Judge vs. Crowd stats.
 */
export async function submitJudgeOverrule(
  params: SubmitJudgeOverruleParams,
  db: OverruleDbClient = prisma
): Promise<SubmitJudgeOverruleResult> {
  const rawPayload =
    params.input !== undefined
      ? params.input
      : {
          roundId: params.roundId,
          pickedContestantId: params.pickedContestantId,
        };

  const parsed = SubmitJudgeOverruleSchema.safeParse(rawPayload);
  if (!parsed.success) {
    throw new MatchValidationError(
      parsed.error.issues[0]?.message ?? "Invalid overrule vote payload.",
      parsed.error.issues
    );
  }

  const trimmedVoterKey = params.voterKey.trim();
  if (trimmedVoterKey.length === 0) {
    throw new MatchValidationError("Voter identity is required.");
  }

  const { roundId, pickedContestantId } = parsed.data;
  const match = await db.match.findUnique({
    where: { id: params.matchId },
    include: {
      contestants: {
        select: { id: true },
      },
      rounds: {
        include: {
          responses: {
            select: { contestantId: true, isRoundWinner: true },
          },
        },
      },
    },
  });

  if (!match) {
    throw new MatchNotFoundError();
  }

  if (match.status !== "completed") {
    throw new MatchConflictError(
      "Crowd overrule voting opens once the match is completed."
    );
  }

  const round = match.rounds.find((item) => item.id === roundId);
  if (!round) {
    throw new MatchValidationError("Round does not belong to this match.");
  }

  const isContestantInMatch = match.contestants.some(
    (contestant) => contestant.id === pickedContestantId
  );
  if (!isContestantInMatch) {
    throw new MatchValidationError(
      "Picked contestant does not belong to this match."
    );
  }

  const winningResponse = round.responses.find(
    (response) => response.isRoundWinner
  );
  const agreedWithJudge = winningResponse?.contestantId === pickedContestantId;

  await db.judgeOverrule.upsert({
    where: {
      roundId_voterKey: {
        roundId,
        voterKey: trimmedVoterKey,
      },
    },
    create: {
      roundId,
      voterKey: trimmedVoterKey,
      userId: params.userId ?? null,
      pickedContestantId,
      agreedWithJudge,
    },
    update: {
      pickedContestantId,
      agreedWithJudge,
      ...(params.userId ? { userId: params.userId } : {}),
    },
  });

  const roundVotes = await db.judgeOverrule.findMany({
    where: { roundId },
    select: {
      voterKey: true,
      pickedContestantId: true,
      agreedWithJudge: true,
    },
  });

  const stats = computeRoundOverruleStats(roundId, roundVotes, trimmedVoterKey);

  return {
    ...stats,
    matchId: match.id,
    agreedWithJudge,
  };
}
