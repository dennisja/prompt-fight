import { z } from "zod";

import {
  AI_PROVIDER_IDS,
  AiProviderIdSchema,
  isAiProviderId,
  type AiProviderId,
} from "@/lib/ai";

import { MatchValidationError } from "./errors";
import type { MatchWithDetails } from "./serializer";

export const SubmitModelGuessSchema = z
  .object({
    guesses: z.record(z.string(), AiProviderIdSchema).default({}),
    isSkipped: z.boolean().default(false),
  })
  .superRefine((data, ctx) => {
    if (data.isSkipped) return;
    const providers = Object.values(data.guesses);
    if (providers.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["guesses"],
        message:
          "Assign a model provider to every contestant before unmasking.",
      });
      return;
    }
    if (new Set(providers).size !== providers.length) {
      ctx.addIssue({
        code: "custom",
        path: ["guesses"],
        message: "Each contestant must be assigned a unique model provider.",
      });
    }
  });

export type SubmitModelGuessInput = z.input<typeof SubmitModelGuessSchema>;

export type ContestantUnmaskBreakdown = {
  contestantId: string;
  slotIndex: number;
  mascotId: string;
  displayName: string;
  guessedProvider: AiProviderId | null;
  actualProvider: AiProviderId;
  actualModelId: string;
  isCorrect: boolean;
};

export function toProviderId(raw: string): AiProviderId {
  return isAiProviderId(raw) ? raw : AI_PROVIDER_IDS[0];
}

export function parseStoredGuesses(raw: unknown): Record<string, AiProviderId> {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return {};
  const result: Record<string, AiProviderId> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (isAiProviderId(value)) result[key] = value;
  }
  return result;
}

export function buildGuessBreakdown(
  contestants: MatchWithDetails["contestants"],
  guesses: Record<string, AiProviderId> | null
): { breakdown: ContestantUnmaskBreakdown[]; correctCount: number } {
  let correctCount = 0;
  const breakdown = [...contestants]
    .sort((a, b) => a.slotIndex - b.slotIndex)
    .map((contestant) => {
      const actualProvider = toProviderId(contestant.provider);
      const guessedProvider = guesses?.[contestant.id] ?? null;
      const isCorrect =
        guessedProvider !== null && guessedProvider === actualProvider;
      if (isCorrect) correctCount += 1;
      return {
        contestantId: contestant.id,
        slotIndex: contestant.slotIndex,
        mascotId: contestant.mascotId,
        displayName: contestant.displayName,
        guessedProvider,
        actualProvider,
        actualModelId: contestant.modelId,
        isCorrect,
      };
    });
  return { breakdown, correctCount };
}

export function validateContestantGuessMapping(
  contestants: MatchWithDetails["contestants"],
  guesses: Record<string, AiProviderId>
): Record<string, AiProviderId> {
  const expectedIds = new Set(contestants.map((c) => c.id));
  const providedIds = Object.keys(guesses);
  if (
    providedIds.length !== expectedIds.size ||
    providedIds.some((id) => !expectedIds.has(id))
  ) {
    throw new MatchValidationError(
      "Provide a model provider guess for every contestant in this match."
    );
  }
  const seen = new Set<AiProviderId>();
  const normalized: Record<string, AiProviderId> = {};
  for (const contestant of contestants) {
    const provider = guesses[contestant.id];
    if (!provider || seen.has(provider)) {
      throw new MatchValidationError(
        "Each contestant must be assigned a unique model provider."
      );
    }
    seen.add(provider);
    normalized[contestant.id] = provider;
  }
  return normalized;
}
