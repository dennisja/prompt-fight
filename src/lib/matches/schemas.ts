import { z } from "zod";

import {
  ArenaIdSchema,
  FormatIdSchema,
  JudgePersonaIdSchema,
  ReactionStampIdSchema,
  StageThemeIdSchema,
  getArenaFormat,
  validateMatchTopic,
} from "@/lib/arenas";

export const MATCH_MODES = ["autonomous", "human_judge"] as const;
export const MatchModeSchema = z.enum(MATCH_MODES);
export type MatchMode = z.infer<typeof MatchModeSchema>;

export const MATCH_STATUSES = ["in_progress", "completed"] as const;
export const MatchStatusSchema = z.enum(MATCH_STATUSES);
export type MatchStatus = z.infer<typeof MatchStatusSchema>;

export const ROUND_STATUSES = [
  "pending",
  "awaiting_human_judge",
  "completed",
] as const;
export const RoundStatusSchema = z.enum(ROUND_STATUSES);
export type RoundStatus = z.infer<typeof RoundStatusSchema>;

export const MIN_MATCH_ROUNDS = 1;
export const MAX_MATCH_ROUNDS = 5;
export const DEFAULT_MATCH_ROUNDS = 3;
export const MAX_JUDGMENT_COMMENT_LENGTH = 200;
export const MAX_NEXT_PROMPT_OVERRIDE_LENGTH = 200;

const OptionalTrimmedNoteSchema = (maxLength: number, label: string) =>
  z
    .string()
    .trim()
    .max(maxLength, `${label} must be ${maxLength} characters or fewer.`)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined));

export const CreateMatchSchema = z
  .object({
    mode: MatchModeSchema,
    arenaId: ArenaIdSchema,
    formatId: FormatIdSchema,
    stageTheme: StageThemeIdSchema.optional(),
    judgePersonaId: JudgePersonaIdSchema.optional(),
    topic: z.string().trim().min(1, "Topic is required."),
    totalRounds: z
      .number()
      .int("Total rounds must be a whole number.")
      .min(MIN_MATCH_ROUNDS, `Matches need at least ${MIN_MATCH_ROUNDS} round.`)
      .max(
        MAX_MATCH_ROUNDS,
        `Matches can have at most ${MAX_MATCH_ROUNDS} rounds.`
      )
      .default(DEFAULT_MATCH_ROUNDS),
  })
  .superRefine((data, ctx) => {
    const format = getArenaFormat(data.formatId);
    if (format.arenaId !== data.arenaId) {
      ctx.addIssue({
        code: "custom",
        path: ["formatId"],
        message: `Format "${data.formatId}" does not belong to arena "${data.arenaId}".`,
      });
      return;
    }

    const topicCheck = validateMatchTopic({
      formatId: data.formatId,
      topic: data.topic,
    });
    if (!topicCheck.ok) {
      ctx.addIssue({
        code: "custom",
        path: ["topic"],
        message: topicCheck.reason,
      });
    }
  });

export type CreateMatchInput = z.infer<typeof CreateMatchSchema>;

export const SubmitHumanJudgmentSchema = z.object({
  roundId: z.string().trim().min(1).optional(),
  winnerContestantId: z
    .string()
    .trim()
    .min(1, "Winner contestant is required."),
  whyTags: z
    .array(ReactionStampIdSchema)
    .min(1, "Select at least 1 reaction tag.")
    .max(3, "Select at most 3 reaction tags.")
    .refine(
      (tags) => new Set(tags).size === tags.length,
      "Reaction tags must be unique."
    ),
  comment: OptionalTrimmedNoteSchema(MAX_JUDGMENT_COMMENT_LENGTH, "Comment"),
  nextPromptOverride: OptionalTrimmedNoteSchema(
    MAX_NEXT_PROMPT_OVERRIDE_LENGTH,
    "Next prompt override"
  ),
});

export type SubmitHumanJudgmentInput = z.infer<
  typeof SubmitHumanJudgmentSchema
>;
