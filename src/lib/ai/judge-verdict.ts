import { z } from "zod";

export const CANDIDATE_LABELS = [
  "Candidate A",
  "Candidate B",
  "Candidate C",
] as const;

export type CandidateLabel = (typeof CANDIDATE_LABELS)[number];

export const JudgeDecisionSchema = z.enum(["continue_topic", "new_prompt"]);
export type JudgeDecision = z.infer<typeof JudgeDecisionSchema>;

const JudgeCandidateEvaluationSchema = z.object({
  label: z.enum(CANDIDATE_LABELS),
  score: z
    .number()
    .min(0)
    .max(10)
    .transform((value) => Math.round(value * 10) / 10),
  note: z
    .string()
    .trim()
    .min(1)
    .transform((value) => value.slice(0, 220)),
});

export const JudgeVerdictSchema = z
  .object({
    evaluations: z.array(JudgeCandidateEvaluationSchema).length(3),
    winnerLabel: z.enum(CANDIDATE_LABELS),
    judgeSummary: z
      .string()
      .trim()
      .min(1)
      .transform((value) => value.slice(0, 400)),
    decision: JudgeDecisionSchema,
    nextPromptSuggestion: z
      .string()
      .nullish()
      .transform((value) => {
        const trimmed = value?.trim();
        return trimmed && trimmed.length > 0
          ? trimmed.slice(0, 240)
          : undefined;
      }),
  })
  .refine(
    (verdict) => {
      const seen = new Set(verdict.evaluations.map((item) => item.label));
      return CANDIDATE_LABELS.every((label) => seen.has(label));
    },
    {
      message:
        "Judge verdict must evaluate Candidate A, Candidate B, and Candidate C exactly once.",
    }
  );

export type JudgeVerdict = z.infer<typeof JudgeVerdictSchema>;

function extractJsonPayload(raw: string): string {
  const trimmed = raw.trim();
  const fenced = /```(?:json)?\s*([\s\S]*?)\s*```/i.exec(trimmed);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

export function parseJudgeJson(raw: string): JudgeVerdict {
  const jsonText = extractJsonPayload(raw);
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch (error) {
    const preview = raw.trim().slice(0, 160);
    throw new Error(
      `AI Judge returned invalid JSON: ${error instanceof Error ? error.message : String(error)}${preview ? ` (preview: ${preview})` : " (empty response)"}`,
      { cause: error }
    );
  }
  return JudgeVerdictSchema.parse(parsed);
}
