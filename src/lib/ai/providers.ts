import { createOpenAI } from "@ai-sdk/openai";
import { generateText, type LanguageModel } from "ai";
import { z } from "zod";

import { pickRandomMascots, type MascotId } from "@/lib/arenas";
import { getEnv } from "@/lib/env";

export const AI_PROVIDER_IDS = ["openai", "gemini", "grok", "claude"] as const;

export const AiProviderIdSchema = z.enum(AI_PROVIDER_IDS);
export type AiProviderId = z.infer<typeof AiProviderIdSchema>;

export type AiProviderConfig = {
  id: AiProviderId;
  displayName: string;
  shortName: string;
  defaultModelId: string;
};

export const AI_PROVIDERS: Record<AiProviderId, AiProviderConfig> = {
  openai: {
    id: "openai",
    displayName: "OpenAI",
    shortName: "GPT",
    defaultModelId: "gpt-5.4-mini",
  },
  gemini: {
    id: "gemini",
    displayName: "Google Gemini",
    shortName: "Gemini",
    defaultModelId: "gemini-3.8-flash",
  },
  grok: {
    id: "grok",
    displayName: "xAI Grok",
    shortName: "Grok",
    defaultModelId: "grok-4.20-non-reasoning",
  },
  claude: {
    id: "claude",
    displayName: "Anthropic Claude",
    shortName: "Claude",
    defaultModelId: "claude-sonnet-5-5",
  },
};

export function getProviderModelId(
  provider: AiProviderId,
  rawEnv: NodeJS.ProcessEnv = process.env
): string {
  const env = getEnv(rawEnv);
  const overrideMap: Record<AiProviderId, string | undefined> = {
    openai: env.OPENAI_MODEL,
    gemini: env.GEMINI_MODEL,
    grok: env.XAI_MODEL,
    claude: env.ANTHROPIC_MODEL,
  };
  return overrideMap[provider] ?? AI_PROVIDERS[provider].defaultModelId;
}

export const AI_PROVIDER_LIST: readonly AiProviderConfig[] =
  AI_PROVIDER_IDS.map((id) => AI_PROVIDERS[id]);

export function isAiProviderId(value: unknown): value is AiProviderId {
  return (
    typeof value === "string" &&
    (AI_PROVIDER_IDS as readonly string[]).includes(value)
  );
}

export function getAiProvider(id: AiProviderId): AiProviderConfig {
  return AI_PROVIDERS[id];
}

export type ContestantSlotIndex = 0 | 1 | 2;

export type AssignedContestant = {
  slotIndex: ContestantSlotIndex;
  mascotId: MascotId;
  displayName: string;
  provider: AiProviderId;
  modelId: string;
};

export type AssignedJudge = {
  provider: AiProviderId;
  modelId: string;
};

export type MatchLineup = {
  contestants: [AssignedContestant, AssignedContestant, AssignedContestant];
  judge: AssignedJudge;
};

const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";
const OPENROUTER_APP_TITLE = "PromptFight";

export function shuffleArray<T>(
  items: readonly T[],
  rng: () => number = Math.random
): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const rawIndex = Math.floor(rng() * (i + 1));
    const swapIndex = Math.max(0, Math.min(i, rawIndex));
    const current = copy[i];
    const target = copy[swapIndex];
    if (current !== undefined && target !== undefined) {
      copy[i] = target;
      copy[swapIndex] = current;
    }
  }
  return copy;
}

/**
 * Draws 3 distinct masked contestants from the 4-provider pool and seats the
 * remaining 4th provider as the independent Judge so no provider judges itself.
 */
export function assignMatchLineup(
  rng: () => number = Math.random,
  rawEnv: NodeJS.ProcessEnv = process.env
): MatchLineup {
  const shuffledProviders = shuffleArray(AI_PROVIDER_IDS, rng);
  const mascots = pickRandomMascots(3, rng);

  const [p0, p1, p2, judgeProvider] = shuffledProviders;
  const [m0, m1, m2] = mascots;

  if (!p0 || !p1 || !p2 || !judgeProvider || !m0 || !m1 || !m2) {
    throw new Error(
      "Failed to assemble a complete 3-contestant + 1-judge lineup"
    );
  }

  return {
    contestants: [
      {
        slotIndex: 0,
        mascotId: m0.id,
        displayName: m0.name,
        provider: p0,
        modelId: getProviderModelId(p0, rawEnv),
      },
      {
        slotIndex: 1,
        mascotId: m1.id,
        displayName: m1.name,
        provider: p1,
        modelId: getProviderModelId(p1, rawEnv),
      },
      {
        slotIndex: 2,
        mascotId: m2.id,
        displayName: m2.name,
        provider: p2,
        modelId: getProviderModelId(p2, rawEnv),
      },
    ],
    judge: {
      provider: judgeProvider,
      modelId: getProviderModelId(judgeProvider, rawEnv),
    },
  };
}

/**
 * Creates a Chat Completions language model routed through OpenRouter.
 * Uses `.chat()` because OpenRouter implements the OpenAI Chat Completions API.
 */
export function createOpenRouterModel(
  modelId: string,
  rawEnv: NodeJS.ProcessEnv = process.env
): LanguageModel {
  const env = getEnv(rawEnv);

  if (!env.OPENROUTER_API_KEY) {
    throw new Error(
      "OPENROUTER_API_KEY is required when AI_MOCK_MODE is false."
    );
  }

  const openrouter = createOpenAI({
    baseURL: OPENROUTER_BASE_URL,
    apiKey: env.OPENROUTER_API_KEY,
    headers: {
      "HTTP-Referer": env.NEXT_PUBLIC_APP_URL,
      "X-Title": OPENROUTER_APP_TITLE,
    },
  });

  return openrouter.chat(modelId);
}

export type TextGeneratorInput = {
  provider?: AiProviderId;
  modelId: string;
  system: string;
  prompt: string;
  maxOutputTokens: number;
  timeoutMs: number;
};

export type TextGeneratorFn = (input: TextGeneratorInput) => Promise<string>;

export async function generateOpenRouterText(
  input: TextGeneratorInput
): Promise<string> {
  const result = await generateText({
    model: createOpenRouterModel(input.modelId),
    system: input.system,
    prompt: input.prompt,
    maxOutputTokens: input.maxOutputTokens,
    abortSignal: AbortSignal.timeout(input.timeoutMs),
  });
  return result.text;
}
