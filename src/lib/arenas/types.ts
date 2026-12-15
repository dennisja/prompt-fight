import { z } from "zod";

import {
  MASCOT_IDS,
  REACTION_STAMP_IDS,
  STAGE_THEME_IDS,
  type MascotId,
  type ReactionStampId,
  type StageThemeId,
} from "@/ui";

export type { MascotId, ReactionStampId, StageThemeId };

export const ARENA_IDS = ["comedy", "sports", "academia"] as const;

export const FORMAT_IDS = [
  "roast-me",
  "scenes-from-a-hat",
  "worst-advice",
  "hot-take-duel",
  "press-meltdown",
  "reviewer-two-roast",
  "eli5-duel",
] as const;

export const JUDGE_PERSONA_IDS = [
  "ruthless-heckler",
  "overcaffeinated-pundit",
  "reviewer-two",
] as const;

export const RUBRIC_DIMENSIONS = [
  "punchiness",
  "originality",
  "specificity",
  "brevity",
] as const;

export const ArenaIdSchema = z.enum(ARENA_IDS);
export type ArenaId = z.infer<typeof ArenaIdSchema>;

export const FormatIdSchema = z.enum(FORMAT_IDS);
export type FormatId = z.infer<typeof FormatIdSchema>;

export const JudgePersonaIdSchema = z.enum(JUDGE_PERSONA_IDS);
export type JudgePersonaId = z.infer<typeof JudgePersonaIdSchema>;

export const RubricDimensionSchema = z.enum(RUBRIC_DIMENSIONS);
export type RubricDimension = z.infer<typeof RubricDimensionSchema>;

export const StageThemeIdSchema = z.enum(STAGE_THEME_IDS);
export const MascotIdSchema = z.enum(MASCOT_IDS);
export const ReactionStampIdSchema = z.enum(REACTION_STAMP_IDS);

export const RubricWeightsSchema = z
  .object({
    punchiness: z.number().min(0).max(1),
    originality: z.number().min(0).max(1),
    specificity: z.number().min(0).max(1),
    brevity: z.number().min(0).max(1),
  })
  .refine(
    (weights) => {
      const total =
        weights.punchiness +
        weights.originality +
        weights.specificity +
        weights.brevity;
      return Math.abs(total - 1) < 0.001;
    },
    { message: "Rubric weights must sum to 1" }
  );

export type RubricWeights = z.infer<typeof RubricWeightsSchema>;

export const ArenaFormatConfigSchema = z.object({
  id: FormatIdSchema,
  arenaId: ArenaIdSchema,
  name: z.string().min(1),
  tagline: z.string().min(1),
  description: z.string().min(1),
  maxWords: z.number().int().min(35).max(45),
  defaultRounds: z.number().int().min(1).max(5).default(3),
  promptTemplate: z.string().min(1),
  topicPlaceholder: z.string().min(1),
  sampleTopics: z.array(z.string().min(8)).min(3),
  escalationCurveballs: z.array(z.string().min(8)).min(2),
  rubric: RubricWeightsSchema,
  whyStamps: z.array(ReactionStampIdSchema).min(3).max(6),
  requiresSelfRoastGuardrail: z.boolean().default(false),
});

export type ArenaFormatConfig = z.infer<typeof ArenaFormatConfigSchema>;

export const ArenaPackConfigSchema = z
  .object({
    id: ArenaIdSchema,
    name: z.string().min(1),
    shortName: z.string().min(1),
    tagline: z.string().min(1),
    description: z.string().min(1),
    defaultStageTheme: StageThemeIdSchema,
    defaultJudgePersonaId: JudgePersonaIdSchema,
    formats: z.array(ArenaFormatConfigSchema).min(1),
  })
  .refine(
    (pack) => pack.formats.every((format) => format.arenaId === pack.id),
    { message: "Every format in an Arena Pack must match the pack's arenaId" }
  );

export type ArenaPackConfig = z.infer<typeof ArenaPackConfigSchema>;

export const JudgePersonaConfigSchema = z.object({
  id: JudgePersonaIdSchema,
  name: z.string().min(1),
  title: z.string().min(1),
  tagline: z.string().min(1),
  defaultArenaId: ArenaIdSchema,
  voiceInstructions: z.string().min(1),
  catchphrases: z.array(z.string().min(1)).min(2),
});

export type JudgePersonaConfig = z.infer<typeof JudgePersonaConfigSchema>;

export const MascotPersonaConfigSchema = z.object({
  id: MascotIdSchema,
  name: z.string().min(1),
  archetype: z.string().min(1),
  tagline: z.string().min(1),
  stageEntrance: z.string().min(1),
  preferredTone: z.string().min(1),
});

export type MascotPersonaConfig = z.infer<typeof MascotPersonaConfigSchema>;
