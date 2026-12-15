import { AI_PROVIDER_IDS, getAiProvider, type AiProviderId } from "@/lib/ai";
import type { SubmitModelGuessesResult } from "@/lib/matches";
import { isMascotId, type MascotId } from "@/ui";

export const PROVIDER_CHIP_LABELS: Record<AiProviderId, string> = {
  openai: "OpenAI",
  gemini: "Gemini",
  grok: "Grok",
  claude: "Claude",
};

const FALLBACK_MASCOT: MascotId = "velvet-fox";

export type AssignmentMap = Record<string, AiProviderId>;

type ApiErrorPayload = { error?: string };

export function resolveMascotId(rawMascotId: string): MascotId {
  return isMascotId(rawMascotId) ? rawMascotId : FALLBACK_MASCOT;
}

export function getProviderDisplayName(providerId: AiProviderId): string {
  return getAiProvider(providerId).displayName;
}

export function assignProviderToContestant(
  current: AssignmentMap,
  contestantId: string,
  provider: AiProviderId
): AssignmentMap {
  const next: AssignmentMap = { ...current };
  if (next[contestantId] === provider) {
    delete next[contestantId];
    return next;
  }

  // Reassigning a provider already placed on another mascot moves it cleanly.
  for (const [otherId, assigned] of Object.entries(next)) {
    if (assigned === provider) {
      delete next[otherId];
    }
  }
  next[contestantId] = provider;
  return next;
}

export function findLeftoverProvider(
  assignments: AssignmentMap,
  contestantCount: number
): AiProviderId | null {
  const used = new Set(Object.values(assignments));
  if (used.size !== contestantCount) return null;
  return AI_PROVIDER_IDS.find((id) => !used.has(id)) ?? null;
}

export async function readGuessErrorMessage(
  response: Response,
  fallback: string
): Promise<string> {
  try {
    const payload = (await response.json()) as ApiErrorPayload;
    if (typeof payload.error === "string" && payload.error.trim().length > 0) {
      return payload.error;
    }
  } catch {
    // Fall through to caller's default message.
  }
  return fallback;
}

export function resolveHeadlineBadge(
  result: SubmitModelGuessesResult,
  labels: {
    skipped: string;
    perfectWithBonus: (correct: number, total: number) => string;
    perfectNoBonus: (correct: number, total: number) => string;
    score: (correct: number, total: number) => string;
  }
): { label: string; variant: "gold" | "success" | "neutral" } {
  if (result.isSkipped) {
    return { label: labels.skipped, variant: "neutral" };
  }
  const isPerfect =
    result.totalCount > 0 && result.correctCount === result.totalCount;
  if (isPerfect && result.detectiveBonus.awarded) {
    return {
      label: labels.perfectWithBonus(result.correctCount, result.totalCount),
      variant: "gold",
    };
  }
  if (isPerfect) {
    return {
      label: labels.perfectNoBonus(result.correctCount, result.totalCount),
      variant: "gold",
    };
  }
  return {
    label: labels.score(result.correctCount, result.totalCount),
    variant: result.correctCount > 0 ? "success" : "neutral",
  };
}
