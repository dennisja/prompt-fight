import { describe, expect, it } from "vitest";

import { InsufficientCreditsError } from "@/lib/credits";
import {
  MatchConflictError,
  MatchNotFoundError,
  MatchValidationError,
  createMatch,
  executeNextRound,
  getMatchForUser,
  serializeMatchForClient,
  submitHumanJudgment,
} from "@/lib/matches";

import { createFakeMatchDb } from "./fake-match-db";

const FIXED_RNG = () => 0.42;

describe("matches service", () => {
  describe("createMatch", () => {
    it("should create a Mode 1 match, deduct 1 credit, and redact provider identities", async () => {
      const fake = createFakeMatchDb([{ id: "user-1", creditBalance: 3 }]);

      const result = await createMatch(
        "user-1",
        {
          mode: "autonomous",
          arenaId: "comedy",
          formatId: "roast-me",
          topic: "I am a software engineer who owns 14 mechanical keyboards.",
          totalRounds: 3,
        },
        { db: fake.db, rng: FIXED_RNG, generateSlug: () => "slug-mode1" }
      );

      expect(result.creditsSpent).toBe(1);
      expect(result.creditBalance).toBe(2);
      expect(fake.getUser("user-1").creditBalance).toBe(2);
      expect(result.match.shareSlug).toBe("slug-mode1");
      expect(result.match.stageTheme).toBe("neon");
      expect(result.match.judgePersonaId).toBe("ruthless-heckler");
      expect(result.match.providersRevealed).toBe(false);
      expect(result.match.judgeProvider).toBeNull();
      expect(result.match.judgeModelId).toBeNull();
      expect(result.match.contestants).toHaveLength(3);
      for (const contestant of result.match.contestants) {
        expect(contestant.provider).toBeNull();
        expect(contestant.modelId).toBeNull();
      }

      const raw = fake.getRawMatch(result.match.id);
      expect(raw?.judgeProvider).toBeTruthy();
      expect(
        raw?.contestants.every((c) => c.provider !== raw.judgeProvider)
      ).toBe(true);
    });

    it("should reject Mode 1 creation with InsufficientCreditsError and roll back when balance is 0", async () => {
      const fake = createFakeMatchDb([{ id: "user-broke", creditBalance: 0 }]);

      await expect(
        createMatch(
          "user-broke",
          {
            mode: "autonomous",
            arenaId: "sports",
            formatId: "hot-take-duel",
            topic: "Playoff overtime rules ruin championship drama.",
          },
          { db: fake.db, rng: FIXED_RNG }
        )
      ).rejects.toBeInstanceOf(InsufficientCreditsError);

      expect(fake.getUser("user-broke").creditBalance).toBe(0);
      expect(fake.listRawMatches()).toHaveLength(0);
    });

    it("should allow Mode 2 match creation at 0 credits without deducting balance", async () => {
      const fake = createFakeMatchDb([{ id: "user-free", creditBalance: 0 }]);

      const result = await createMatch(
        "user-free",
        {
          mode: "human_judge",
          arenaId: "academia",
          formatId: "eli5-duel",
          topic: "Explain quantum entanglement using socks in a dryer.",
          totalRounds: 3,
        },
        { db: fake.db, rng: FIXED_RNG }
      );

      expect(result.creditsSpent).toBe(0);
      expect(result.creditBalance).toBeUndefined();
      expect(fake.getUser("user-free").creditBalance).toBe(0);
      expect(result.match.stageTheme).toBe("paper");
      expect(result.match.mode).toBe("human_judge");
    });

    it("should reject format-arena mismatches and unsafe third-party roast topics", async () => {
      const fake = createFakeMatchDb([{ id: "user-1", creditBalance: 3 }]);

      await expect(
        createMatch(
          "user-1",
          {
            mode: "human_judge",
            arenaId: "comedy",
            formatId: "hot-take-duel",
            topic: "Some sports hot take that does not match comedy.",
          },
          { db: fake.db }
        )
      ).rejects.toBeInstanceOf(MatchValidationError);

      await expect(
        createMatch(
          "user-1",
          {
            mode: "human_judge",
            arenaId: "comedy",
            formatId: "roast-me",
            topic: "Roast my coworker @john_doe who never refills the coffee.",
          },
          { db: fake.db }
        )
      ).rejects.toBeInstanceOf(MatchValidationError);
    });
  });

  describe("executeNextRound (Mode 1 autonomous)", () => {
    it("should execute all rounds with AI judge, complete the match, and keep providers redacted until unmasking", async () => {
      const fake = createFakeMatchDb([{ id: "user-1", creditBalance: 2 }]);
      const { match } = await createMatch(
        "user-1",
        {
          mode: "autonomous",
          arenaId: "comedy",
          formatId: "scenes-from-a-hat",
          topic: "Things you should never say during a job interview.",
          totalRounds: 2,
        },
        { db: fake.db, rng: FIXED_RNG }
      );

      const round1 = await executeNextRound("user-1", match.id, {
        db: fake.db,
        isMockMode: true,
        rng: FIXED_RNG,
      });

      expect(round1.round.roundNumber).toBe(1);
      expect(round1.round.status).toBe("completed");
      expect(round1.round.responses).toHaveLength(3);
      expect(round1.round.responses.every((r) => r.aiScore !== null)).toBe(
        true
      );
      expect(round1.match.status).toBe("in_progress");
      expect(round1.match.judgeProvider).toBeNull();

      const round2 = await executeNextRound("user-1", match.id, {
        db: fake.db,
        isMockMode: true,
        rng: FIXED_RNG,
      });

      expect(round2.round.roundNumber).toBe(2);
      expect(round2.match.status).toBe("completed");
      expect(round2.match.winnerContestantId).toBeTruthy();
      expect(round2.match.providersRevealed).toBe(false);
      expect(round2.match.judgeProvider).toBeNull();
      expect(
        round2.match.contestants.every(
          (c) => c.provider === null && c.modelId === null
        )
      ).toBe(true);

      await expect(
        executeNextRound("user-1", match.id, { db: fake.db, isMockMode: true })
      ).rejects.toBeInstanceOf(MatchConflictError);
    });
  });

  describe("Mode 2 human judge flow & earn-back", () => {
    it("should pause for human judgment, enforce conflict on double round, and award +1 credit on the 3rd judged round", async () => {
      const fake = createFakeMatchDb([{ id: "judge-user", creditBalance: 0 }]);
      const { match } = await createMatch(
        "judge-user",
        {
          mode: "human_judge",
          arenaId: "comedy",
          formatId: "worst-advice",
          topic: "How to survive a four-hour dentist appointment.",
          totalRounds: 3,
        },
        { db: fake.db, rng: FIXED_RNG }
      );

      const winnerId = match.contestants[0]?.id ?? "";
      expect(winnerId).toBeTruthy();

      for (let roundIndex = 1; roundIndex <= 3; roundIndex += 1) {
        const exec = await executeNextRound("judge-user", match.id, {
          db: fake.db,
          isMockMode: true,
        });

        expect(exec.round.status).toBe("awaiting_human_judge");
        expect(exec.round.responses.every((r) => r.aiScore === null)).toBe(
          true
        );

        if (roundIndex === 1) {
          await expect(
            executeNextRound("judge-user", match.id, {
              db: fake.db,
              isMockMode: true,
            })
          ).rejects.toBeInstanceOf(MatchConflictError);
        }

        const judged = await submitHumanJudgment(
          "judge-user",
          match.id,
          {
            winnerContestantId: winnerId,
            whyTags: ["clever", "specific"],
            comment: `Round ${roundIndex} nailed the timing.`,
            ...(roundIndex === 1
              ? {
                  nextPromptOverride:
                    "Now make it worse with a waiting-room playlist.",
                }
              : {}),
          },
          { db: fake.db }
        );

        expect(judged.earnBack.judgedRoundsCount).toBe(roundIndex);
        if (roundIndex < 3) {
          expect(judged.earnBack.hasEarnedCredit).toBe(false);
          expect(judged.earnBack.balance).toBe(0);
          expect(judged.match.status).toBe("in_progress");
        } else {
          expect(judged.earnBack.hasEarnedCredit).toBe(true);
          expect(judged.earnBack.balance).toBe(1);
          expect(judged.match.status).toBe("completed");
          expect(judged.match.winnerContestantId).toBe(winnerId);
        }
      }

      const finalRaw = fake.getRawMatch(match.id);
      expect(finalRaw?.rounds[1]?.prompt).toBe(
        "Now make it worse with a waiting-room playlist."
      );
      expect(fake.getUser("judge-user").creditBalance).toBe(1);
    });

    it("should reject human judgment on another user's match or invalid contestant", async () => {
      const fake = createFakeMatchDb([
        { id: "owner", creditBalance: 0 },
        { id: "stranger", creditBalance: 0 },
      ]);
      const { match } = await createMatch(
        "owner",
        {
          mode: "human_judge",
          arenaId: "sports",
          formatId: "press-meltdown",
          topic: "Coach blames the stadium lights for a 30-point loss.",
          totalRounds: 1,
        },
        { db: fake.db, rng: FIXED_RNG }
      );

      await executeNextRound("owner", match.id, {
        db: fake.db,
        isMockMode: true,
      });

      await expect(
        submitHumanJudgment(
          "stranger",
          match.id,
          {
            winnerContestantId: match.contestants[0]?.id ?? "",
            whyTags: ["savage"],
          },
          { db: fake.db }
        )
      ).rejects.toBeInstanceOf(MatchNotFoundError);

      await expect(
        submitHumanJudgment(
          "owner",
          match.id,
          {
            winnerContestantId: "non-existent-contestant",
            whyTags: ["savage"],
          },
          { db: fake.db }
        )
      ).rejects.toBeInstanceOf(MatchValidationError);
    });
  });

  describe("serializeMatchForClient & getMatchForUser redaction invariant", () => {
    it("should reveal provider and modelId ONLY when match is completed AND canRevealProviders is true", async () => {
      const fake = createFakeMatchDb([{ id: "user-1", creditBalance: 2 }]);
      const { match } = await createMatch(
        "user-1",
        {
          mode: "autonomous",
          arenaId: "academia",
          formatId: "reviewer-two-roast",
          topic: "We trained a neural net on 12 tweets and solved economics.",
          totalRounds: 1,
        },
        { db: fake.db, rng: FIXED_RNG }
      );

      const rawInProgress = fake.getRawMatch(match.id);
      expect(rawInProgress).toBeDefined();
      if (!rawInProgress) return;

      // Even if caller passes canRevealProviders: true while in_progress, identities stay redacted.
      const inProgressSerialized = serializeMatchForClient(rawInProgress, {
        canRevealProviders: true,
      });
      expect(inProgressSerialized.providersRevealed).toBe(false);
      expect(inProgressSerialized.judgeProvider).toBeNull();
      expect(inProgressSerialized.judgeModelId).toBeNull();
      expect(
        inProgressSerialized.contestants.every(
          (c) => c.provider === null && c.modelId === null
        )
      ).toBe(true);

      await executeNextRound("user-1", match.id, {
        db: fake.db,
        isMockMode: true,
      });

      const hiddenAfterComplete = await getMatchForUser("user-1", match.id, {
        db: fake.db,
        canRevealProviders: false,
      });
      expect(hiddenAfterComplete?.status).toBe("completed");
      expect(hiddenAfterComplete?.providersRevealed).toBe(false);
      expect(hiddenAfterComplete?.judgeProvider).toBeNull();

      const revealedAfterComplete = await getMatchForUser("user-1", match.id, {
        db: fake.db,
        canRevealProviders: true,
      });
      expect(revealedAfterComplete?.providersRevealed).toBe(true);
      expect(revealedAfterComplete?.judgeProvider).toBeTruthy();
      expect(revealedAfterComplete?.judgeModelId).toBeTruthy();
      expect(
        revealedAfterComplete?.contestants.every(
          (c) => c.provider !== null && c.modelId !== null
        )
      ).toBe(true);

      const nonOwnerView = await getMatchForUser("other-user", match.id, {
        db: fake.db,
        canRevealProviders: true,
      });
      expect(nonOwnerView).toBeNull();
    });
  });
});
