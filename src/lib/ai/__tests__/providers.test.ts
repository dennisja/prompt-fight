import { describe, expect, it } from "vitest";

import {
  AI_PROVIDER_IDS,
  AI_PROVIDERS,
  assignMatchLineup,
  createOpenRouterModel,
  getAiProvider,
  getProviderModelId,
  inferProviderFromModelId,
  isAiProviderId,
  resolveProviderModel,
  toDirectModelId,
  toOpenRouterModelId,
  type AiProviderId,
} from "@/lib/ai";

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe("AI providers and cross-judge lineup", () => {
  it("should expose metadata, defaults, env overrides, and guards for all 4 providers", () => {
    expect(AI_PROVIDER_IDS).toEqual(["openai", "gemini", "grok", "claude"]);
    expect(AI_PROVIDERS.openai.defaultModelId).toBe("gpt-5.4-mini");
    expect(AI_PROVIDERS.gemini.defaultModelId).toBe("gemini-3.8-flash");
    expect(AI_PROVIDERS.grok.defaultModelId).toBe("grok-4.20-non-reasoning");
    expect(AI_PROVIDERS.claude.defaultModelId).toBe("claude-sonnet-5-5");

    expect(
      getProviderModelId("gemini", {
        NODE_ENV: "test",
        GEMINI_MODEL: "gemini-3.5-flash-lite",
      })
    ).toBe("gemini-3.5-flash-lite");
    expect(getProviderModelId("openai", { NODE_ENV: "test" })).toBe(
      "gpt-5.4-mini"
    );

    expect(isAiProviderId("claude")).toBe(true);
    expect(isAiProviderId("unknown")).toBe(false);
    expect(isAiProviderId(42)).toBe(false);
    expect(getAiProvider("grok").displayName).toBe("xAI Grok");
  });

  it("should assign 3 distinct masked contestants and seat the 4th provider as judge with 0% self-judging across 100 iterations", () => {
    const rng = createSeededRng(20261215);
    const observedJudges = new Set<AiProviderId>();

    for (let i = 0; i < 100; i += 1) {
      const lineup = assignMatchLineup(rng);
      const contestantProviders = lineup.contestants.map((c) => c.provider);
      const contestantMascots = lineup.contestants.map((c) => c.mascotId);
      const slots = lineup.contestants.map((c) => c.slotIndex);

      expect(slots).toEqual([0, 1, 2]);
      expect(new Set(contestantProviders).size).toBe(3);
      expect(new Set(contestantMascots).size).toBe(3);
      expect(contestantProviders).not.toContain(lineup.judge.provider);

      const allFour = new Set([...contestantProviders, lineup.judge.provider]);
      expect(allFour.size).toBe(4);
      expect(lineup.judge.modelId).toBe(
        AI_PROVIDERS[lineup.judge.provider].defaultModelId
      );
      observedJudges.add(lineup.judge.provider);
    }

    expect(observedJudges.size).toBe(4);
  });

  it("should throw a clear error when OPENROUTER_API_KEY is missing and create a model when set", () => {
    expect(() =>
      createOpenRouterModel("openai/gpt-5.4-mini", {
        NODE_ENV: "test",
        AI_MOCK_MODE: "false",
      })
    ).toThrow("OPENROUTER_API_KEY is required");

    const model = createOpenRouterModel("anthropic/claude-sonnet-5-5", {
      NODE_ENV: "test",
      OPENROUTER_API_KEY: "sk-or-test-key",
      NEXT_PUBLIC_APP_URL: "https://promptfight.example",
    });

    expect(model).toBeDefined();
  });

  it("should resolve direct provider models when native API keys are set and fall back to OpenRouter otherwise", () => {
    expect(inferProviderFromModelId("gpt-5.4-mini")).toBe("openai");
    expect(inferProviderFromModelId("gemini-3.8-flash")).toBe("gemini");
    expect(inferProviderFromModelId("grok-4.20-non-reasoning")).toBe("grok");
    expect(inferProviderFromModelId("claude-sonnet-5-5")).toBe("claude");
    expect(inferProviderFromModelId("custom/unknown")).toBeNull();

    expect(toDirectModelId("openai", "openai/gpt-5.4-mini")).toBe(
      "gpt-5.4-mini"
    );
    expect(toDirectModelId("gemini", "google/gemini-3.8-flash")).toBe(
      "gemini-3.8-flash"
    );
    expect(toDirectModelId("grok", "x-ai/grok-4.20-non-reasoning")).toBe(
      "grok-4.20-non-reasoning"
    );
    expect(toDirectModelId("claude", "claude-sonnet-5-5")).toBe(
      "claude-sonnet-5-5"
    );

    expect(toOpenRouterModelId("openai", "gpt-5.4-mini")).toBe(
      "openai/gpt-5.4-mini"
    );
    expect(toOpenRouterModelId("gemini", "gemini-3.8-flash")).toBe(
      "google/gemini-3.8-flash"
    );
    expect(toOpenRouterModelId("grok", "grok-4.20-non-reasoning")).toBe(
      "x-ai/grok-4.20-non-reasoning"
    );
    expect(toOpenRouterModelId("claude", "claude-sonnet-5-5")).toBe(
      "anthropic/claude-sonnet-5-5"
    );
    expect(toOpenRouterModelId("claude", "anthropic/claude-sonnet-5-5")).toBe(
      "anthropic/claude-sonnet-5-5"
    );

    const openaiModel = resolveProviderModel(
      { provider: "openai", modelId: "gpt-5.4-mini" },
      { NODE_ENV: "test", OPENAI_API_KEY: "sk-openai-test" }
    );
    const geminiModel = resolveProviderModel(
      { provider: "gemini", modelId: "gemini-3.8-flash" },
      { NODE_ENV: "test", GEMINI_API_KEY: "gemini-test" }
    );
    const geminiAliasModel = resolveProviderModel(
      { provider: "gemini", modelId: "gemini-3.8-flash" },
      { NODE_ENV: "test", GOOGLE_GENERATIVE_AI_API_KEY: "google-test" }
    );
    const grokModel = resolveProviderModel(
      { provider: "grok", modelId: "grok-4.20-non-reasoning" },
      { NODE_ENV: "test", XAI_API_KEY: "xai-test" }
    );
    const claudeModel = resolveProviderModel(
      { provider: "claude", modelId: "claude-sonnet-5-5" },
      { NODE_ENV: "test", ANTHROPIC_API_KEY: "sk-ant-test" }
    );
    const openrouterFallback = resolveProviderModel(
      { provider: "claude", modelId: "claude-sonnet-5-5" },
      { NODE_ENV: "test", OPENROUTER_API_KEY: "sk-or-fallback" }
    );

    expect(openaiModel).toBeDefined();
    expect(geminiModel).toBeDefined();
    expect(geminiAliasModel).toBeDefined();
    expect(grokModel).toBeDefined();
    expect(claudeModel).toBeDefined();
    expect(openrouterFallback).toBeDefined();

    expect(() =>
      resolveProviderModel(
        { provider: "claude", modelId: "claude-sonnet-5-5" },
        { NODE_ENV: "test", AI_MOCK_MODE: "false" }
      )
    ).toThrow(/ANTHROPIC_API_KEY/);
  });
});
