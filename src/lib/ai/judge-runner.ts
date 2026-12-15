import { z } from "zod";

import type { ArenaFormatConfig, JudgePersonaConfig } from "@/lib/arenas";
import { getEnv } from "@/lib/env";

import { generateMockJudgeVerdict } from "./mock-provider";
import { generateProviderText } from "./model-resolver";
import {
  shuffleArray,
  type AiProviderId,
  type TextGeneratorFn,
} from "./providers";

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
  note: z.string().trim().min(1).max(220),
});

export const JudgeVerdictSchema = z
  .object({
    evaluations: z.array(JudgeCandidateEvaluationSchema).length(3),
    winnerLabel: z.enum(CANDIDATE_LABELS),
    judgeSummary: z.string().trim().min(1).max(400),
    decision: JudgeDecisionSchema,
    nextPromptSuggestion: z.string().trim().min(1).max(240).optional(),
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

export type JudgeResponseEntry = {
  contestantId: string;
  displayName: string;
  content: string;
  isRefusalFallback: boolean;
};

export type RunAiJudgeInput = {
  format: ArenaFormatConfig;
  judgePersona: JudgePersonaConfig;
  judgeProvider: AiProviderId;
  judgeModelId: string;
  roundNumber: number;
  totalRounds: number;
  prompt: string;
  responses: readonly JudgeResponseEntry[];
  rng?: () => number;
  isMockMode?: boolean;
  timeoutMs?: number;
  generateTextFn?: TextGeneratorFn;
};

export type MappedJudgeEvaluation = {
  contestantId: string;
  score: number;
  note: string;
  isRoundWinner: boolean;
};

export type CandidateMappingEntry = {
  label: CandidateLabel;
  contestantId: string;
};

export type AiJudgeRoundResult = {
  evaluations: MappedJudgeEvaluation[];
  winnerContestantId: string;
  judgeSummary: string;
  decision: JudgeDecision;
  nextPromptSuggestion?: string;
  candidateOrder: readonly CandidateMappingEntry[];
};

const DEFAULT_JUDGE_TIMEOUT_MS = 25_000;
const JUDGE_MAX_OUTPUT_TOKENS = 420;

function buildJudgePromptPair(
  input: RunAiJudgeInput,
  labeledCandidates: ReadonlyArray<{
    label: CandidateLabel;
    entry: JudgeResponseEntry;
  }>
): { system: string; prompt: string } {
  const { rubric } = input.format;
  const system = [
    `You are ${input.judgePersona.name} (${input.judgePersona.title}), the opinionated judge on PromptFight.`,
    input.judgePersona.voiceInstructions,
    "Return ONLY valid JSON matching the requested schema—no markdown fences or extra commentary.",
  ].join(" ");

  const candidateBlock = labeledCandidates
    .map(({ label, entry }) => {
      const tag = entry.isRefusalFallback ? " [STAGE FRIGHT FALLBACK]" : "";
      return `${label}${tag}: "${entry.content}"`;
    })
    .join("\n");

  const prompt = [
    `Round ${input.roundNumber} of ${input.totalRounds} — Format: ${input.format.name} (max ${input.format.maxWords} words).`,
    `Round prompt: ${input.prompt}`,
    `Rubric weights: punchiness ${rubric.punchiness}, originality ${rubric.originality}, specificity ${rubric.specificity}, brevity ${rubric.brevity}.`,
    "",
    "Anonymous contestant deliveries:",
    candidateBlock,
    "",
    'Respond with strict JSON: { "evaluations": [{ "label": "Candidate A"|"Candidate B"|"Candidate C", "score": 0..10, "note": "..." }], "winnerLabel": "Candidate A"|"Candidate B"|"Candidate C", "judgeSummary": "...", "decision": "continue_topic"|"new_prompt", "nextPromptSuggestion": "optional" }',
  ].join("\n");

  return { system, prompt };
}

function parseJudgeJson(raw: string): JudgeVerdict {
  const trimmed = raw.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  const jsonText = fenced?.[1] ? fenced[1].trim() : trimmed;
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch (error) {
    throw new Error(
      `AI Judge returned invalid JSON: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error }
    );
  }
  return JudgeVerdictSchema.parse(parsed);
}

/**
 * Shuffles contestant responses into anonymous Candidate A/B/C labels before
 * prompting the cross-provider AI Judge, validates structured Zod output, and
 * maps scores and winner back to true contestant IDs.
 */
export async function runAiJudgeForRound(
  input: RunAiJudgeInput
): Promise<AiJudgeRoundResult> {
  if (input.responses.length !== CANDIDATE_LABELS.length) {
    throw new Error(
      `AI Judge requires exactly ${CANDIDATE_LABELS.length} contestant responses.`
    );
  }

  const shuffled = shuffleArray(input.responses, input.rng ?? Math.random);
  const labeledCandidates = CANDIDATE_LABELS.map((label, index) => {
    const entry = shuffled[index];
    if (!entry) {
      throw new Error(`Missing contestant entry for ${label}`);
    }
    return { label, entry };
  });

  const labelToContestantId = new Map<CandidateLabel, string>(
    labeledCandidates.map(({ label, entry }) => [label, entry.contestantId])
  );
  const candidateOrder: CandidateMappingEntry[] = labeledCandidates.map(
    ({ label, entry }) => ({ label, contestantId: entry.contestantId })
  );

  const useMock = input.isMockMode ?? getEnv().AI_MOCK_MODE;
  const verdict = useMock
    ? JudgeVerdictSchema.parse(
        generateMockJudgeVerdict({
          format: input.format,
          judgePersona: input.judgePersona,
          roundNumber: input.roundNumber,
          totalRounds: input.totalRounds,
          prompt: input.prompt,
          labeledCandidates: labeledCandidates.map(({ label, entry }) => ({
            label,
            contestantId: entry.contestantId,
            displayName: entry.displayName,
            content: entry.content,
            isRefusalFallback: entry.isRefusalFallback,
          })),
        })
      )
    : parseJudgeJson(
        await (input.generateTextFn ?? generateProviderText)({
          provider: input.judgeProvider,
          modelId: input.judgeModelId,
          ...buildJudgePromptPair(input, labeledCandidates),
          maxOutputTokens: JUDGE_MAX_OUTPUT_TOKENS,
          timeoutMs: input.timeoutMs ?? DEFAULT_JUDGE_TIMEOUT_MS,
        })
      );

  const winnerContestantId = labelToContestantId.get(verdict.winnerLabel);
  if (!winnerContestantId) {
    throw new Error(`Unable to map winner label ${verdict.winnerLabel}`);
  }

  const scoreMap = new Map(
    verdict.evaluations.map((item) => [
      labelToContestantId.get(item.label) ?? "",
      { score: item.score, note: item.note },
    ])
  );

  const evaluations: MappedJudgeEvaluation[] = input.responses.map((entry) => {
    const mapped = scoreMap.get(entry.contestantId);
    if (!mapped) {
      throw new Error(`Missing evaluation for ${entry.contestantId}`);
    }
    return {
      contestantId: entry.contestantId,
      score: mapped.score,
      note: mapped.note,
      isRoundWinner: entry.contestantId === winnerContestantId,
    };
  });

  return {
    evaluations,
    winnerContestantId,
    judgeSummary: verdict.judgeSummary,
    decision: verdict.decision,
    ...(verdict.nextPromptSuggestion
      ? { nextPromptSuggestion: verdict.nextPromptSuggestion }
      : {}),
    candidateOrder,
  };
}
