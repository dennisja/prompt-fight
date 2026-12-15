import { describe, expect, it } from "vitest";

import {
  ARENA_FORMATS,
  ARENA_PACK_LIST,
  ARENA_PACKS,
  ArenaFormatConfigSchema,
  ArenaPackConfigSchema,
  getArenaFormat,
  getArenaPack,
  getJudgePersona,
  getMascotPersona,
  isArenaId,
  isFormatId,
  isJudgePersonaId,
  JUDGE_PERSONA_LIST,
  JUDGE_PERSONAS,
  listFormatsForArena,
  MASCOT_PERSONA_LIST,
  MASCOT_PERSONAS,
  pickRandomMascots,
  RubricWeightsSchema,
} from "@/lib/arenas";
import { MASCOT_IDS, REACTION_STAMP_IDS, STAGE_THEME_IDS } from "@/ui";

describe("Arena Packs", () => {
  it("should expose Comedy (neon), Sports (arena), and Academia (paper) packs with valid schemas", () => {
    expect(ARENA_PACK_LIST).toHaveLength(3);
    expect(ARENA_PACKS.comedy.defaultStageTheme).toBe("neon");
    expect(ARENA_PACKS.comedy.defaultJudgePersonaId).toBe("ruthless-heckler");
    expect(ARENA_PACKS.sports.defaultStageTheme).toBe("arena");
    expect(ARENA_PACKS.sports.defaultJudgePersonaId).toBe(
      "overcaffeinated-pundit"
    );
    expect(ARENA_PACKS.academia.defaultStageTheme).toBe("paper");
    expect(ARENA_PACKS.academia.defaultJudgePersonaId).toBe("reviewer-two");

    for (const pack of ARENA_PACK_LIST) {
      expect(() => ArenaPackConfigSchema.parse(pack)).not.toThrow();
      expect(STAGE_THEME_IDS).toContain(pack.defaultStageTheme);
      expect(JUDGE_PERSONAS[pack.defaultJudgePersonaId].defaultArenaId).toBe(
        pack.id
      );
    }
  });

  it("should define all 7 formats with 35-45 word caps, normalized rubrics, and valid UI stamps", () => {
    const allFormats = Object.values(ARENA_FORMATS);
    expect(allFormats).toHaveLength(7);

    expect(listFormatsForArena("comedy").map((format) => format.id)).toEqual([
      "roast-me",
      "scenes-from-a-hat",
      "worst-advice",
    ]);
    expect(listFormatsForArena("sports").map((format) => format.id)).toEqual([
      "hot-take-duel",
      "press-meltdown",
    ]);
    expect(listFormatsForArena("academia").map((format) => format.id)).toEqual([
      "reviewer-two-roast",
      "eli5-duel",
    ]);

    for (const format of allFormats) {
      expect(format.maxWords).toBeGreaterThanOrEqual(35);
      expect(format.maxWords).toBeLessThanOrEqual(45);
      expect(format.defaultRounds).toBe(3);
      expect(format.sampleTopics.length).toBeGreaterThanOrEqual(3);
      expect(format.escalationCurveballs.length).toBeGreaterThanOrEqual(2);

      const rubricSum =
        format.rubric.punchiness +
        format.rubric.originality +
        format.rubric.specificity +
        format.rubric.brevity;
      expect(rubricSum).toBeCloseTo(1, 5);

      for (const stamp of format.whyStamps) {
        expect(REACTION_STAMP_IDS).toContain(stamp);
      }
    }

    expect(getArenaFormat("roast-me").requiresSelfRoastGuardrail).toBe(true);
    expect(getArenaFormat("scenes-from-a-hat").requiresSelfRoastGuardrail).toBe(
      false
    );
    expect(getArenaFormat("hot-take-duel").maxWords).toBe(40);
    expect(getArenaFormat("reviewer-two-roast").maxWords).toBe(45);
  });

  it("should provide accurate lookup helpers and type guards", () => {
    expect(getArenaPack("comedy")).toBe(ARENA_PACKS.comedy);
    expect(getArenaFormat("eli5-duel").arenaId).toBe("academia");
    expect(isArenaId("sports")).toBe(true);
    expect(isArenaId("cooking")).toBe(false);
    expect(isFormatId("press-meltdown")).toBe(true);
    expect(isFormatId("unknown-format")).toBe(false);
    expect(isJudgePersonaId("reviewer-two")).toBe(true);
    expect(isJudgePersonaId("random-judge")).toBe(false);
  });

  it("should reject invalid word caps, rubric sums, or mismatched pack formats via Zod", () => {
    const invalidRubric = RubricWeightsSchema.safeParse({
      punchiness: 0.5,
      originality: 0.5,
      specificity: 0.2,
      brevity: 0.1,
    });
    expect(invalidRubric.success).toBe(false);

    const invalidWordCap = ArenaFormatConfigSchema.safeParse({
      ...getArenaFormat("roast-me"),
      maxWords: 60,
    });
    expect(invalidWordCap.success).toBe(false);

    const mismatchedPack = ArenaPackConfigSchema.safeParse({
      ...ARENA_PACKS.sports,
      formats: [getArenaFormat("roast-me")],
    });
    expect(mismatchedPack.success).toBe(false);
  });
});

describe("Arena Personas", () => {
  it("should align all 6 mascot personas with UI MASCOT_IDS and define 3 judge personas", () => {
    expect(MASCOT_PERSONA_LIST.map((mascot) => mascot.id)).toEqual([
      ...MASCOT_IDS,
    ]);
    expect(getMascotPersona("velvet-fox").name).toBe("Velvet Fox");
    expect(
      MASCOT_PERSONAS["professor-cactus"].preferredTone.length
    ).toBeGreaterThan(0);

    expect(JUDGE_PERSONA_LIST).toHaveLength(3);
    expect(getJudgePersona("ruthless-heckler").defaultArenaId).toBe("comedy");
    expect(getJudgePersona("overcaffeinated-pundit").defaultArenaId).toBe(
      "sports"
    );
    expect(getJudgePersona("reviewer-two").defaultArenaId).toBe("academia");
  });

  it("should pick distinct mascots deterministically and reject out-of-range counts", () => {
    let seed = 0.25;
    const deterministicRng = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };

    const firstPick = pickRandomMascots(3, deterministicRng);
    expect(firstPick).toHaveLength(3);
    expect(new Set(firstPick.map((mascot) => mascot.id)).size).toBe(3);

    const allSix = pickRandomMascots(6, () => 0.5);
    expect(allSix).toHaveLength(6);
    expect(new Set(allSix.map((mascot) => mascot.id)).size).toBe(6);

    expect(() => pickRandomMascots(0)).toThrow(RangeError);
    expect(() => pickRandomMascots(7)).toThrow(RangeError);
    expect(() => pickRandomMascots(2.5)).toThrow(RangeError);
  });
});
