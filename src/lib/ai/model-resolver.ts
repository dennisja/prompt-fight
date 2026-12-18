import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { createXai } from "@ai-sdk/xai";
import { generateText, type LanguageModel } from "ai";

import { getEnv } from "@/lib/env";

import {
  createOpenRouterModel,
  type AiProviderId,
  type TextGeneratorInput,
} from "./providers";

const PROVIDER_PREFIXES: Record<AiProviderId, string> = {
  openai: "openai/",
  gemini: "google/",
  grok: "x-ai/",
  claude: "anthropic/",
};

const PROVIDER_ENV_KEYS: Record<AiProviderId, string> = {
  openai: "OPENAI_API_KEY",
  gemini: "GEMINI_API_KEY (or GOOGLE_GENERATIVE_AI_API_KEY)",
  grok: "XAI_API_KEY",
  claude: "ANTHROPIC_API_KEY",
};

// OpenRouter uses dotted Anthropic names (claude-3.5-haiku) whereas Anthropic's
// direct API expects hyphenated IDs (claude-3-5-haiku-latest).
const ANTHROPIC_DIRECT_MODEL_ALIASES: Record<string, string> = {
  "claude-3.5-haiku": "claude-3-5-haiku-latest",
  "claude-3.5-sonnet": "claude-3-5-sonnet-latest",
};

export function inferProviderFromModelId(modelId: string): AiProviderId | null {
  const normalized = modelId.trim().toLowerCase();
  if (normalized.startsWith("openai/") || normalized.startsWith("gpt-")) {
    return "openai";
  }
  if (normalized.startsWith("google/") || normalized.startsWith("gemini-")) {
    return "gemini";
  }
  if (normalized.startsWith("x-ai/") || normalized.startsWith("grok-")) {
    return "grok";
  }
  if (normalized.startsWith("anthropic/") || normalized.startsWith("claude-")) {
    return "claude";
  }
  return null;
}

export function toDirectModelId(
  provider: AiProviderId,
  modelId: string
): string {
  const prefix = PROVIDER_PREFIXES[provider];
  const stripped = modelId.startsWith(prefix)
    ? modelId.slice(prefix.length)
    : modelId;

  if (provider === "claude") {
    return ANTHROPIC_DIRECT_MODEL_ALIASES[stripped] ?? stripped;
  }
  return stripped;
}

export function toOpenRouterModelId(
  provider: AiProviderId | null,
  modelId: string
): string {
  if (modelId.includes("/") || !provider) {
    return modelId;
  }
  return `${PROVIDER_PREFIXES[provider]}${modelId}`;
}

export type ResolveProviderModelInput = {
  provider?: AiProviderId;
  modelId: string;
};

/**
 * Resolves a Vercel AI SDK LanguageModel, preferring each provider's direct API
 * key over OpenRouter so users with native keys avoid third-party gateway fees.
 */
export function resolveProviderModel(
  input: ResolveProviderModelInput,
  rawEnv: NodeJS.ProcessEnv = process.env
): LanguageModel {
  const env = getEnv(rawEnv);
  const provider = input.provider ?? inferProviderFromModelId(input.modelId);

  if (provider === "openai" && env.OPENAI_API_KEY) {
    const openai = createOpenAI({ apiKey: env.OPENAI_API_KEY });
    return openai.chat(toDirectModelId("openai", input.modelId));
  }

  const geminiKey = env.GEMINI_API_KEY ?? env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (provider === "gemini" && geminiKey) {
    const google = createGoogleGenerativeAI({ apiKey: geminiKey });
    return google(toDirectModelId("gemini", input.modelId));
  }

  if (provider === "grok" && env.XAI_API_KEY) {
    const xai = createXai({ apiKey: env.XAI_API_KEY });
    return xai(toDirectModelId("grok", input.modelId));
  }

  if (provider === "claude" && env.ANTHROPIC_API_KEY) {
    const anthropic = createAnthropic({ apiKey: env.ANTHROPIC_API_KEY });
    return anthropic(toDirectModelId("claude", input.modelId));
  }

  if (env.OPENROUTER_API_KEY) {
    return createOpenRouterModel(
      toOpenRouterModelId(provider, input.modelId),
      rawEnv
    );
  }

  const expectedKey = provider
    ? PROVIDER_ENV_KEYS[provider]
    : "a provider API key";
  throw new Error(
    `Missing API key for ${provider ?? input.modelId}: set ${expectedKey} (or OPENROUTER_API_KEY) when AI_MOCK_MODE is false.`
  );
}

export async function generateProviderText(
  input: TextGeneratorInput
): Promise<string> {
  const provider = input.provider ?? inferProviderFromModelId(input.modelId);
  const result = await generateText({
    model: resolveProviderModel({
      provider: input.provider,
      modelId: input.modelId,
    }),
    system: input.system,
    prompt: input.prompt,
    maxOutputTokens: input.maxOutputTokens,
    abortSignal: AbortSignal.timeout(input.timeoutMs),
    ...(provider === "gemini"
      ? {
          providerOptions: {
            google: {
              thinkingConfig: {
                thinkingLevel: "low",
              },
            },
          },
        }
      : {}),
  });
  return result.text;
}
